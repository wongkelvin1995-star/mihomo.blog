#!/usr/bin/env node
/**
 * 校验 templates/ 下的全部 YAML 模板，并把校验记录写入 data/template-checks.json。
 *
 * 做的检查：
 *  1. 清单一致：manifest.json 里登记的文件都存在，目录里没有未登记的 YAML。
 *  2. 语法：用与实验室相同的检查函数（yaml 解析库）解析，不得有错误。
 *  3. 引用关系：规则指向的策略、代理组成员、RULE-SET 引用的集合都能在文件内找到。
 *  4. 安全默认值：allow-lan 必须显式为 false；TUN 与 DNS 不得启用；控制端点不得出现在非回环地址；
 *     不得出现 skip-cert-verify: true；凭据类字段只能是 <…> 占位符。
 *  5. 没有真实服务：所有网址、域名、IP 只能是占位符、保留域名或文档保留网段。
 *  6. 文件头注释必须写明“适用”与“验证程度”。
 *  7. kind=local-demo 的模板不得含占位符，也不得定义任何节点。
 *
 *  8. 文件头声称通过内核检查的模板，必须在 data/kernel-checks.json 里有哈希一致的通过记录。
 *
 * 本脚本自己不执行内核；内核检查（mihomo -t）由 scripts/kernel-check.mjs 单独完成。
 *
 * 用法：node scripts/validate-templates.mjs   （需要 Node 22.18+，可直接导入 .ts）
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { checkYaml } from '../src/lib/yaml-check.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'templates');
const OUT = path.join(ROOT, 'data', 'template-checks.json');
const KERNEL = path.join(ROOT, 'data', 'kernel-checks.json');

const BLOCKING_CODES = new Set([
  'ALLOW_LAN', 'CONTROLLER_EXPOSED', 'CONTROLLER_NO_SECRET', 'SKIP_CERT_VERIFY', 'RULE_UNKNOWN_POLICY', 'RULE_UNKNOWN_SET',
  'GROUP_UNKNOWN_MEMBER', 'GROUP_UNKNOWN_PROVIDER', 'DUPLICATE_NAME', 'RULE_INCOMPLETE', 'RULES_NOT_LIST', 'RULE_NOT_STRING',
  'DNS_LISTEN_EXPOSED', 'DNS_DEFAULT_NAMESERVER', 'TUN_ENABLED', 'MULTIPLE_DOCS', 'ROOT_NOT_MAP', 'TAG_RESOLVE_FAILED', 'MATCH_NOT_LAST', 'NO_FINAL_MATCH',
]);
const SECRET_KEYS = /^(password|passwd|secret|uuid|token|private-key|pre-shared-key|psk|auth|auth-str|username)$/i;
const PLACEHOLDER = /^<[^<>]+>$/;
const ALLOWED_DOMAIN = /(^|\.)(example\.(com|org|net)|test|lan|local|invalid)$/i;

const inRange = (ip, base, bits) => {
  const n = (s) => s.split('.').reduce((a, b) => (a << 8) + Number(b), 0) >>> 0;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (n(ip) & mask) === (n(base) & mask);
};
const ALLOWED_V4 = [
  ['127.0.0.0', 8], // 回环
  ['192.0.2.0', 24], ['198.51.100.0', 24], ['203.0.113.0', 24], // RFC 5737 文档示例
  ['198.18.0.0', 15], // RFC 2544 基准测试（fake-ip 默认网段）
  ['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16], // 私有网段（路由排除示例）
];

/** 遍历解析后的数据，收集 (路径, 键, 标量值) */
function* walk(value, trail = []) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) yield* walk(value[i], [...trail, i]);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) yield* walk(v, [...trail, k]);
  } else {
    yield { trail, key: [...trail].reverse().find((t) => typeof t === 'string') ?? '', value };
  }
}

function checkScalars(data, problems, stats) {
  for (const { trail, key, value } of walk(data)) {
    if (typeof value !== 'string') continue;
    const where = trail.join('.');
    if (value.includes('<') && value.includes('>')) stats.placeholders += 1;
    if (SECRET_KEYS.test(key) && !PLACEHOLDER.test(value.trim())) {
      problems.push(`${where}：凭据类字段必须使用 <…> 占位符`);
    }
    if (PLACEHOLDER.test(value.trim())) continue;
    if (value.startsWith('./') || value.startsWith('../')) continue; // 本地相对路径

    for (const m of value.matchAll(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/g)) {
      const ip = m[1];
      if (ip.split('.').some((p) => Number(p) > 255)) continue;
      if (!ALLOWED_V4.some(([base, bits]) => inRange(ip, base, bits))) problems.push(`${where}：出现了非保留网段的 IPv4 地址 ${ip}`);
    }
    for (const m of value.matchAll(/\b([0-9a-f]{1,4}:[0-9a-f:]+)(?:\/\d+)?/gi)) {
      if (!/^2001:0?db8:/i.test(m[1]) && m[1].includes('::')) problems.push(`${where}：出现了非文档保留网段的 IPv6 地址 ${m[1]}`);
    }
    for (const m of value.matchAll(/\b((?:[a-z0-9-]+\.)+[a-z]{2,})\b/gi)) {
      const host = m[1].toLowerCase();
      if (/\.(yaml|yml|mrs|txt|dat|mmdb|metadb|sock)$/.test(host)) continue; // 文件名
      if (!ALLOWED_DOMAIN.test(host)) problems.push(`${where}：出现了非保留域名 ${host}`);
    }
    // tcp://any:53 这类 dns-hijack 写法不是网址；只检查会连到远端的协议
    if (/^(https?|tls|quic|wss?|h3):\/\//i.test(value) && !/(example\.(com|org|net)|<[^<>]+>)/.test(value)) {
      problems.push(`${where}：出现了指向真实服务的网址`);
    }
  }
}

function checkSafety(data, problems) {
  if (data['allow-lan'] !== false) problems.push('allow-lan 必须显式写为 false');
  if (data.tun?.enable === true) problems.push('tun.enable 不得为 true');
  if (data.dns?.enable === true) problems.push('dns.enable 不得为 true');
  const ctl = data['external-controller'];
  if (ctl !== undefined && !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(String(ctl))) problems.push('external-controller 只能绑定回环地址');
  for (const key of ['external-controller-tls', 'external-controller-unix', 'external-controller-pipe', 'external-doh-server']) {
    if (data[key] !== undefined) problems.push(`模板不应包含 ${key}`);
  }
  if (typeof data.dns?.listen === 'string' && !data.dns.listen.startsWith('127.0.0.1:')) problems.push('dns.listen 只能绑定 127.0.0.1');
  for (const p of ['port', 'socks-port', 'mixed-port', 'redir-port', 'tproxy-port']) {
    if (data[p] !== undefined && (!Number.isInteger(data[p]) || data[p] < 1024 || data[p] > 65535)) problems.push(`${p} 应为 1024–65535 之间的整数`);
  }
}

async function main() {
  const manifest = JSON.parse(await readFile(path.join(DIR, 'manifest.json'), 'utf8'));
  const yamlPkg = JSON.parse(await readFile(path.join(ROOT, 'node_modules', 'yaml', 'package.json'), 'utf8'));
  const kernelRecord = existsSync(KERNEL) ? JSON.parse(await readFile(KERNEL, 'utf8')) : { templates: [] };
  const onDisk = (await readdir(DIR)).filter((f) => /\.ya?ml$/.test(f)).sort();
  const listed = manifest.templates.map((t) => t.file).sort();
  const today = new Date().toISOString().slice(0, 10);
  const previous = existsSync(OUT) ? JSON.parse(await readFile(OUT, 'utf8')) : { templates: [] };
  const prevByFile = new Map(previous.templates.map((t) => [t.file, t]));

  let failed = 0;
  const records = [];
  for (const f of onDisk) if (!listed.includes(f)) { failed += 1; console.error(`✖ ${f}：存在于 templates/ 但没有登记在 manifest.json`); }

  for (const t of manifest.templates) {
    const file = path.join(DIR, t.file);
    const problems = [];
    const stats = { placeholders: 0 };
    if (!existsSync(file)) {
      failed += 1;
      console.error(`✖ ${t.file}：manifest.json 中登记的文件不存在`);
      continue;
    }
    const text = (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');
    const sha256 = createHash('sha256').update(text, 'utf8').digest('hex');

    const result = checkYaml(text);
    if (!result.syntaxOk) problems.push(...result.issues.filter((i) => i.level === 'error').map((i) => `语法错误（第 ${i.line ?? '?'} 行）：${i.message}`));
    for (const i of result.issues) if (BLOCKING_CODES.has(i.code)) problems.push(`${i.code}（第 ${i.line ?? '?'} 行）：${i.message}`);

    if (result.syntaxOk) {
      const data = parse(text, { maxAliasCount: 100 });
      checkSafety(data, problems);
      checkScalars(data, problems, stats);
      if (t.kind === 'local-demo') {
        if (stats.placeholders > 0) problems.push('kind=local-demo 的模板不得含 <…> 占位符');
        if (Array.isArray(data.proxies) && data.proxies.length > 0) problems.push('kind=local-demo 的模板不得定义节点');
        if (data['proxy-providers']) problems.push('kind=local-demo 的模板不得使用 proxy-providers');
      }
    }
    const header = text.split('\n').filter((l) => l.startsWith('#')).slice(0, 12).join('\n');
    if (!/适用：/.test(header)) problems.push('文件头注释缺少“适用：”说明');
    if (!/验证程度：/.test(header)) problems.push('文件头注释缺少“验证程度：”说明');
    const kernelTested = kernelRecord.templates.some((k) => k.file === t.file && k.sha256 === sha256 && k.result === 'pass');
    if (/内核配置检查/.test(header) !== kernelTested) {
      problems.push(kernelTested ? '已有内核检查记录，但文件头的“验证程度”没有写明' : '文件头声称通过内核检查，但没有哈希一致的记录：请重跑 scripts/kernel-check.mjs');
    }
    if (!header.includes(t.file)) problems.push('文件头注释里的文件名与实际不符');
    for (const field of ['purpose', 'impact', 'expected', 'rollback']) if (!t[field]) problems.push(`manifest 缺少 ${field}`);
    if (!t.changelog?.length) problems.push('manifest 缺少修改记录');

    const hints = result.issues.filter((i) => !BLOCKING_CODES.has(i.code) && i.level !== 'error').map((i) => i.code);
    const ok = problems.length === 0;
    if (!ok) failed += 1;
    console.log(`${ok ? '✔' : '✖'} ${t.file}  [${t.kind}]  ${text.split('\n').length - 1} 行  sha256 ${sha256.slice(0, 12)}…${hints.length ? `  提示：${[...new Set(hints)].join(', ')}` : ''}`);
    for (const p of problems) console.log(`    - ${p}`);

    const prev = prevByFile.get(t.file);
    records.push({
      file: t.file,
      kind: t.kind,
      sha256,
      result: ok ? 'pass' : 'fail',
      kernelTested,
      // 只有文件内容变化时才更新校验日期，避免无意义的改动
      checkedAt: prev && prev.sha256 === sha256 && prev.result === (ok ? 'pass' : 'fail') ? prev.checkedAt : today,
      problems,
    });
  }

  const next = {
    note: '由 scripts/validate-templates.mjs 生成。result=pass 表示通过 YAML 语法、引用关系与本站安全规则检查；kernelTested 表示 data/kernel-checks.json 里有哈希一致的 mihomo -t 通过记录。没有任何模板启动运行过。',
    parser: `yaml ${yamlPkg.version}`,
    templates: records,
  };
  if (JSON.stringify(previous) !== JSON.stringify(next)) {
    await writeFile(OUT, JSON.stringify(next, null, 2) + '\n', 'utf8');
    console.log(`\n已更新 ${path.relative(ROOT, OUT)}`);
  }
  console.log(`\n模板 ${records.length} 个：通过 ${records.filter((r) => r.result === 'pass').length}，失败 ${failed}；其中 ${records.filter((r) => r.kernelTested).length} 个另有内核 -t 通过记录。（没有启动运行）`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
