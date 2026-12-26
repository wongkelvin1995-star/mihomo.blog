#!/usr/bin/env node
/**
 * IndexNow 提交脚本（默认只演练，不发任何请求）。
 *
 * 工作方式：
 *  1. 读取 dist/sitemap.xml，对每个地址对应的 HTML 计算内容哈希；
 *  2. 与 data/indexnow-state.json（上一次成功提交时的哈希）比较，得出新增、修改、删除的地址；
 *  3. 加 --submit 时：先确认线上的 key 文件返回 200 且内容与 key 完全一致，再向 IndexNow 提交变化的地址；
 *     记录 HTTP 状态码到 data/indexnow-log.json；只有 200/202 才更新状态文件。
 *
 * 重要：
 *  - 200/202 只表示“已接收”，不等于已被收录，更不等于排名。
 *  - key 由站长生成并保管：把 <key>.txt（内容就是 key 本身）放进 public/，部署后再运行。
 *    key 通过环境变量 INDEXNOW_KEY 传入，脚本不会把它写进日志。
 *  - 必须在正式域名部署完成之后运行；本地构建、预览部署都不应提交。
 *
 * 用法：
 *   node scripts/indexnow.mjs                 演练：只列出变化的地址
 *   INDEXNOW_KEY=xxxx node scripts/indexnow.mjs --submit
 *   node scripts/indexnow.mjs --baseline      不提交，只把当前内容记为基线（首次上线前用）
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const STATE = path.join(ROOT, 'data', 'indexnow-state.json');
const LOG = path.join(ROOT, 'data', 'indexnow-log.json');
const HOST = 'mihomo.blog';
const ORIGIN = `https://${HOST}`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const SUBMIT = process.argv.includes('--submit');
const BASELINE = process.argv.includes('--baseline');
const MAX_RETRY = 2;

const readJson = async (file, fallback) => (existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : fallback);

async function currentHashes() {
  const sitemap = path.join(DIST, 'sitemap.xml');
  if (!existsSync(sitemap)) throw new Error('找不到 dist/sitemap.xml，请先运行 npm run build');
  const xml = await readFile(sitemap, 'utf8');
  const hashes = {};
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = m[1];
    const rel = new URL(url).pathname;
    const file = path.join(DIST, rel.endsWith('/') ? rel + 'index.html' : rel);
    const html = await readFile(file, 'utf8');
    // 只取 <main> 的内容：页眉页脚与带哈希的资源文件名变化不算页面内容变化
    const main = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? html;
    hashes[url] = createHash('sha256').update(main).digest('hex').slice(0, 32);
  }
  return hashes;
}

async function verifyKeyFile(key) {
  const keyLocation = `${ORIGIN}/${key}.txt`;
  const res = await fetch(keyLocation, { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
  if (res.status !== 200) throw new Error(`key 文件返回 HTTP ${res.status}（必须直接返回 200，不能跳转）`);
  const body = (await res.text()).trim();
  if (body !== key) throw new Error('key 文件的内容与 INDEXNOW_KEY 不一致');
  return keyLocation;
}

async function post(payload) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30_000),
    });
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= MAX_RETRY) return { status: res.status, attempts: attempt + 1 };
    const wait = 5000 * 2 ** attempt;
    console.log(`  HTTP ${res.status}，${wait / 1000} 秒后重试（第 ${attempt + 1} 次）`);
    await new Promise((r) => setTimeout(r, wait));
  }
}

const MEANING = {
  200: '已接收',
  202: '已接收，key 验证尚未完成',
  400: '请求格式有误',
  403: 'key 无效（key 文件找不到或内容不符）',
  422: '地址不属于该主机，或 key 与协议要求不符',
  429: '请求过于频繁',
};

async function main() {
  const now = await currentHashes();
  const state = await readJson(STATE, { submittedAt: null, hashes: {} });
  const prev = state.hashes ?? {};
  const added = Object.keys(now).filter((u) => !(u in prev));
  const changed = Object.keys(now).filter((u) => u in prev && prev[u] !== now[u]);
  const removed = Object.keys(prev).filter((u) => !(u in now));
  const urlList = [...added, ...changed, ...removed];

  console.log(`当前地址 ${Object.keys(now).length} 个；相对上次提交：新增 ${added.length}，修改 ${changed.length}，删除 ${removed.length}`);
  for (const [label, list] of [['新增', added], ['修改', changed], ['删除', removed]]) {
    for (const u of list.slice(0, 80)) console.log(`  [${label}] ${u}`);
    if (list.length > 80) console.log(`  [${label}] …另有 ${list.length - 80} 个`);
  }

  if (BASELINE) {
    await writeFile(STATE, JSON.stringify({ submittedAt: null, baselineAt: new Date().toISOString(), hashes: now }, null, 2) + '\n');
    console.log('\n已把当前内容记为基线（没有发起任何提交）。');
    return 0;
  }
  if (!SUBMIT) {
    console.log('\n演练模式：没有发起任何请求。确认域名已部署、key 文件可访问后，加 --submit 提交。');
    return 0;
  }
  if (urlList.length === 0) {
    console.log('\n没有变化的地址，不提交。');
    return 0;
  }
  const key = process.env.INDEXNOW_KEY;
  if (!key || !/^[A-Za-z0-9-]{8,128}$/.test(key)) {
    console.error('\n缺少环境变量 INDEXNOW_KEY，或格式不符合协议要求（8–128 位的字母、数字或连字符）。');
    return 2;
  }
  let keyLocation;
  try {
    keyLocation = await verifyKeyFile(key);
  } catch (err) {
    console.error(`\n未提交：${err.message}。请确认 public/<key>.txt 已随正式域名部署。`);
    return 2;
  }

  const result = await post({ host: HOST, key, keyLocation, urlList });
  const ok = result.status === 200 || result.status === 202;
  console.log(`\nIndexNow 返回 HTTP ${result.status}（${MEANING[result.status] ?? '未知状态'}），尝试 ${result.attempts} 次，提交 ${urlList.length} 个地址。`);
  console.log(ok ? '提示：“已接收”不代表已被收录或获得排名，请到 Bing 网站管理员工具查看实际情况。' : '提交未成功，状态文件保持不变，下次运行会重新提交这些地址。');

  const log = await readJson(LOG, []);
  log.unshift({ at: new Date().toISOString(), status: result.status, attempts: result.attempts, added: added.length, changed: changed.length, removed: removed.length, urls: urlList });
  await writeFile(LOG, JSON.stringify(log.slice(0, 200), null, 2) + '\n');
  if (ok) await writeFile(STATE, JSON.stringify({ submittedAt: new Date().toISOString(), hashes: now }, null, 2) + '\n');
  return ok ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err.message ?? err);
    process.exit(2);
  },
);
