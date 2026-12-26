#!/usr/bin/env node
/**
 * 更新 README.md 里由数据生成的部分：课程目录、机场对照表、机场详细资料。
 * 只替换 <!-- gen:名称 --> 与 <!-- /gen:名称 --> 之间的内容，其余文字手工维护。
 * 数据来源：src/data/site.ts 的课程地图、data/providers.json。
 * 用法：node scripts/gen-readme.mjs   （改了机场资料或课程后运行）
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COURSE, LABELS } from '../src/data/site.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const README = path.join(ROOT, 'README.md');

// 不是 Markdown 的栏目首页在 README 里有对应的小节
const ANCHORS = { '/clients/': '#客户端选项', '/download/': '#下载内核', '/config/': '#配置选项', '/lab/': '#模板与工具' };

const target = (urlPath) => {
  const base = `src/content/docs${urlPath.slice(0, -1)}`;
  for (const f of [`${base}.md`, `${base}/index.md`]) if (existsSync(path.join(ROOT, f))) return f;
  if (ANCHORS[urlPath]) return ANCHORS[urlPath];
  throw new Error(`${urlPath} 没有对应的 Markdown 文件，也没有登记 README 小节`);
};
const link = (p) => `[${LABELS[p]}](${target(p)})`;
const cell = (s) => String(s).replaceAll('|', '\\|');

const course = [
  '| 级别 | 学什么 | 课时 |',
  '| --- | --- | --- |',
  ...COURSE.map((l) => `| **${l.id} ${l.name}** | ${cell(l.summary)} | ${[...l.lessons, ...(l.electives ?? [])].map(link).join(' · ')} |`),
].join('\n');

const { providers } = JSON.parse(await readFile(path.join(ROOT, 'data', 'providers.json'), 'utf8'));

const table = [
  '| 机场 | 起步价 | 每月流量 | 线路 | 优惠码 | 优惠码限制 | 推广链接 |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...providers.map((p) =>
    `| **${cell(p.name)}** | ¥${p.fromPrice}/月 | ${cell(p.fromTraffic)} | ${cell(p.lineShort)} | \`${p.code.value}\`（${p.code.discount}） | ${cell(p.code.short)} | [前往官网 ↗](${p.url}) |`,
  ),
].join('\n');

const details = providers
  .map((p) => {
    const code = [`\`${p.code.value}\`，${p.code.discount}`, `适用：${p.code.for}`, p.code.not && `不适用：${p.code.not}`, p.code.limit].filter(Boolean).join('；');
    return [
      '<details>',
      `<summary><b>${p.name}</b>${p.en === p.name ? '' : `（${p.en}）`} · ¥${p.fromPrice}/月起</summary>`,
      '',
      p.summary,
      '',
      `**推广链接**：[前往${p.name}官网 ↗](${p.url})`,
      '',
      '| 项目 | 资料 |',
      '| --- | --- |',
      ...[
        ['起步价', `¥${p.fromPrice}/月，每月 ${p.fromTraffic}`],
        ['上线时间', p.founded],
        ['线路', p.line],
        ['节点', p.regions],
        ['协议 / 倍率', `${p.protocol ?? '资料未写明'} / ${p.rate}`],
        ['设备与系统', `${p.devices}；${p.systems}`],
        ['Clash 类客户端', `资料标注${p.clash}。${p.subscription}`],
        ['优惠码', code],
        ['退款 / 试用', `${p.refund}；${p.trial}`],
        ['付款方式', p.payment],
        ['更适合', p.fit],
        ['先留意', p.watch],
        ['站长核对于', p.ownerCheckedAt],
      ].map(([k, v]) => `| ${k} | ${cell(v)} |`),
      '',
      '**全部套餐与价格**',
      '',
      ...p.plans.flatMap((g) => [`- ${g.label}`, ...g.items.map((x) => `  - ${x}`)]),
      '',
      '</details>',
    ].join('\n');
  })
  .join('\n\n');

let text = (await readFile(README, 'utf8')).replaceAll('\r\n', '\n');
for (const [name, body] of Object.entries({ course, 'provider-table': table, 'provider-details': details })) {
  const open = `<!-- gen:${name} -->`;
  const close = `<!-- /gen:${name} -->`;
  const a = text.indexOf(open);
  const b = text.indexOf(close);
  if (a < 0 || b < a) throw new Error(`README.md 里找不到标记 ${open} … ${close}`);
  text = `${text.slice(0, a + open.length)}\n\n${body}\n\n${text.slice(b)}`;
}
await writeFile(README, text);
console.log(`已更新 README.md：${COURSE.length} 级课程，${providers.length} 家机场`);
