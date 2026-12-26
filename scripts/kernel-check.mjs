#!/usr/bin/env node
/**
 * 用真实的 Mihomo 内核检查本地演示模板（只执行 -v 与 -t，不启动代理）。
 *
 * 用法：node scripts/kernel-check.mjs --kernel <内核可执行文件的路径>
 *
 * - 不会下载内核：请自行从上游发行页下载并核对 SHA-256（见 /download/）。
 * - 只检查 manifest.json 里 kind=local-demo 的模板；占位模板含 <…>，替换前不适合交给内核。
 * - 每份模板复制到各自的临时目录再检查，不读写默认配置目录，结束后删除临时目录。
 * - 另用两份故意写错的夹具作对照：如果它们也“通过”，说明检查无效，脚本报错退出。
 * - 结果写入 data/kernel-checks.json，并绑定模板的 SHA-256：模板改动后记录自动失效，需要重跑。
 * - 记录里的本机路径会替换成 <配置目录>。
 *
 * -t 通过只说明该版本内核接受这份配置，不说明运行行为，更不说明能联网。
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'kernel-checks.json');
const argIdx = process.argv.indexOf('--kernel');
const kernel = argIdx > 0 ? path.resolve(process.argv[argIdx + 1] ?? '') : '';
const CONTROLS = ['tests/fixtures/hints-references.yaml', 'tests/fixtures/invalid-tab-indent.yaml'];
const sha = (data) => createHash('sha256').update(data).digest('hex');

if (!kernel || !existsSync(kernel)) {
  console.error('用法：node scripts/kernel-check.mjs --kernel <内核可执行文件的路径>');
  process.exit(2);
}

// 去掉会改变内核行为的环境变量，保证检查的就是这份文件
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLASH_|SAFE_PATHS$)/i.test(k)));
const run = (args) => {
  const r = spawnSync(kernel, args, { encoding: 'utf8', timeout: 60_000, env, windowsHide: true });
  if (r.error) throw r.error;
  return { code: r.status, lines: `${r.stdout}\n${r.stderr}`.split(/\r?\n/).filter((l) => l.trim()) };
};

const work = await mkdtemp(path.join(os.tmpdir(), 'mihomo-check-'));
let bad = 0;
try {
  const v = run(['-v']);
  const version = /\bv\d+\.\d+\.\d+\b/.exec(v.lines[0] ?? '')?.[0];
  if (v.code !== 0 || !version) throw new Error(`无法识别内核版本：${v.lines.join(' / ')}`);
  console.log(v.lines.join('\n') + '\n');

  const check = async (rel) => {
    const text = (await readFile(path.join(ROOT, rel), 'utf8')).replace(/\r\n/g, '\n');
    const dir = path.join(work, path.basename(rel, '.yaml'));
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'config.yaml'), text, 'utf8');
    const r = run(['-t', '-d', dir]);
    // 去掉每次不同的时间戳与耗时，并抹去本机路径
    const output = r.lines.map((l) =>
      l.replace(/^time="[^"]*" /, '').replaceAll(dir + path.sep, '<配置目录>/').replaceAll(dir, '<配置目录>').replace(/total time: [^"]+/, 'total time: …'),
    );
    return { file: path.basename(rel), sha256: sha(text), exitCode: r.code, result: r.code === 0 ? 'pass' : 'fail', output };
  };

  const manifest = JSON.parse(await readFile(path.join(ROOT, 'templates', 'manifest.json'), 'utf8'));
  const templates = [];
  for (const t of manifest.templates.filter((x) => x.kind === 'local-demo')) {
    const r = await check(`templates/${t.file}`);
    if (r.result !== 'pass') bad += 1;
    console.log(`${r.result === 'pass' ? '✔' : '✖'} ${r.file}  exit=${r.exitCode}  ${r.output.at(-1)}`);
    templates.push(r);
  }
  const controls = [];
  for (const c of CONTROLS) {
    const r = await check(c);
    if (r.result !== 'fail') bad += 1;
    console.log(`${r.result === 'fail' ? '✔' : '✖'} 对照 ${r.file}（应当被拒绝）  exit=${r.exitCode}  ${r.output.find((l) => l.includes('level=error')) ?? ''}`);
    controls.push(r);
  }

  const record = {
    note: '由 scripts/kernel-check.mjs 生成。只执行了 mihomo -v 与 mihomo -t，没有启动代理，也没有做任何联网测试。sha256 与模板文件不一致时，该条记录视为失效。',
    checkedAt: new Date().toISOString().slice(0, 10),
    kernel: { version, versionOutput: v.lines, platform: `${process.platform} ${process.arch}`, executable: path.basename(kernel), executableSha256: sha(await readFile(kernel)) },
    templates,
    controls,
  };
  await writeFile(OUT, JSON.stringify(record, null, 2) + '\n', 'utf8');
  console.log(`\n已写入 data/kernel-checks.json。${bad ? `有 ${bad} 项不符合预期。` : '全部符合预期。'}（仅配置检查，不含运行与联网）`);
} finally {
  await rm(work, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);
