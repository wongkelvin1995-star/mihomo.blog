#!/usr/bin/env node
/**
 * 对本地预览跑 Lighthouse（移动端模拟），打印分数；完整报告写入 qa-artifacts/（不入库）。
 *
 * 用法：
 *   npm run build && npm run preview          （另开一个终端保持运行）
 *   node scripts/lighthouse.mjs [--base http://localhost:4321] [路径 ...]
 *
 * 需要本机装有 Chrome；首次运行会通过 npx 下载 lighthouse。
 * 这是实验室数据（模拟的慢速网络与 CPU），不等于真实用户的体验数据。
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const base = baseIdx >= 0 ? args[baseIdx + 1] : 'http://localhost:4321';
const paths = args.filter((a, i) => a.startsWith('/') && i !== baseIdx + 1);
const targets = paths.length ? paths : ['/', '/download/', '/config/rules/', '/course/', '/clients/', '/lab/yaml-check/', '/templates/', '/troubleshooting/'];

const outDir = path.join(ROOT, 'qa-artifacts');
mkdirSync(outDir, { recursive: true });
let below = 0;

for (const p of targets) {
  const name = p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '-');
  const out = path.join(outDir, `lh-${name}.json`);
  if (existsSync(out)) rmSync(out);
  spawnSync(
    'npx',
    ['-y', 'lighthouse', base + p, '--only-categories=performance,accessibility,best-practices,seo', '--form-factor=mobile', '--screenEmulation.mobile',
      '--output=json', `--output-path=${out}`, '--chrome-flags=--headless=new --no-first-run', '--quiet'],
    { cwd: ROOT, shell: true, stdio: 'ignore' },
  );
  if (!existsSync(out)) {
    console.log(`${p.padEnd(24)} 未生成报告（预览服务是否在运行？本机是否有 Chrome？）`);
    below += 1;
    continue;
  }
  const j = JSON.parse(readFileSync(out, 'utf8'));
  const score = (c) => Math.round(j.categories[c].score * 100);
  const s = { perf: score('performance'), a11y: score('accessibility'), bp: score('best-practices'), seo: score('seo') };
  if (s.perf < 90 || s.a11y < 95 || s.seo < 95) below += 1;
  console.log(
    `${p.padEnd(24)} perf=${String(s.perf).padStart(3)} a11y=${String(s.a11y).padStart(3)} bp=${String(s.bp).padStart(3)} seo=${String(s.seo).padStart(3)}` +
      ` | LCP=${j.audits['largest-contentful-paint'].displayValue} CLS=${j.audits['cumulative-layout-shift'].displayValue} TBT=${j.audits['total-blocking-time'].displayValue}`,
  );
  for (const cat of ['accessibility', 'best-practices', 'seo']) {
    for (const ref of j.categories[cat].auditRefs) {
      const a = j.audits[ref.id];
      if (a.score !== null && a.score < 1) console.log(`      [${cat}] ${a.id}：${a.title}`);
    }
  }
}
console.log(`\nLighthouse ${targets.length} 页，未达标（perf<90 或 a11y<95 或 seo<95）：${below}`);
process.exit(below ? 1 : 0);
