#!/usr/bin/env node
/**
 * 从实际页面数据生成 docs/KEYWORD-MAP.md 与 docs/COURSE-MAP.md，保证文档与站点一致。
 * 数据来源：src/content/docs 下各页的 frontmatter、src/data/site.ts 中的静态页面登记与课程地图。
 * 用法：node scripts/gen-docs.mjs   （新增或调整页面后运行）
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { COURSE, LABELS, PLANNED, STATIC_PAGES } from '../src/data/site.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'src', 'content', 'docs');

async function* mdFiles(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* mdFiles(full);
    else if (e.name.endsWith('.md')) yield full;
  }
}
const hanCount = (s) => (s.match(/[\u4e00-\u9fff]/g) ?? []).length;

const pages = [];
for await (const file of mdFiles(CONTENT)) {
  const raw = await readFile(file, 'utf8');
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  const fm = parse(m[1]);
  const id = path.relative(CONTENT, file).split(path.sep).join('/').replace(/\.md$/, '').replace(/(^|\/)index$/, '');
  const body = m[2].replace(/```[\s\S]*?```/g, '');
  pages.push({
    path: `/${id}/`, title: fm.title, h1: fm.h1, keyword: fm.keyword, priority: fm.priority, section: fm.section, duration: fm.duration,
    prereqs: fm.prereqs ?? [], goals: fm.goals ?? [], quiz: (fm.quiz ?? []).length, verify: fm.verify, sources: fm.sources ?? [], words: hanCount(body), kind: 'Markdown',
  });
}
for (const p of STATIC_PAGES) {
  pages.push({ path: p.path, title: p.title, h1: p.h1, keyword: p.keyword, priority: p.priority, section: p.section, duration: p.duration, prereqs: [], goals: [], quiz: null, verify: '—', sources: [], words: null, kind: '.astro' });
}
pages.sort((a, b) => a.path.localeCompare(b.path));
const byPath = new Map(pages.map((p) => [p.path, p]));
const today = new Date().toISOString().slice(0, 10);
const rank = { P0: 0, P1: 1, P2: 2, support: 3 };

// ---------- KEYWORD-MAP ----------
const kwRows = [...pages]
  .sort((a, b) => rank[a.priority] - rank[b.priority] || a.path.localeCompare(b.path))
  .map((p) => `| ${p.priority} | \`${p.path}\` | ${p.keyword} | ${p.title} | ${p.h1} | ${p.kind} |`);
const dupKeywords = [...pages.reduce((m, p) => m.set(p.keyword, [...(m.get(p.keyword) ?? []), p.path]), new Map())].filter(([, v]) => v.length > 1);
const count = (pr) => pages.filter((p) => p.priority === pr).length;

const keywordMap = `# 关键词与 URL 地图

> 本文件由 \`scripts/gen-docs.mjs\` 根据实际页面生成（${today}），请勿手改；调整页面后重新运行脚本。

- 已发布页面 ${pages.length} 个：P0 ${count('P0')}，P1 ${count('P1')}，P2 ${count('P2')}，支撑页 ${count('support')}。另有 2 个不索引的功能页（\`/search/\`、\`/404.html\`）不在表内。
- 每个 URL 只承担一个主要搜索意图；主词“Mihomo”只由首页承担。
- “主词”是规划时确定的意图标签，**不是经过搜索量验证的结果**：本项目没有取得任何搜索量、难度或排名数据（原因见 \`docs/COMPETITOR-RESEARCH.md\`）。上线后应以 Bing 网站管理员工具里的真实查询词为准进行调整。
- 站点不输出 meta keywords。

## 已发布

| 优先级 | URL | 主词（意图） | Title | H1 | 实现 |
| --- | --- | --- | --- | --- | --- |
${kwRows.join('\n')}

## 主词唯一性检查

${dupKeywords.length === 0 ? '没有两个页面使用相同的主词。' : dupKeywords.map(([k, v]) => `- **${k}**：${v.join('、')}`).join('\n')}

## 规划中、尚未发布

这些地址目前不生成页面，也不在站点地图里。

| URL | 主词 | 未发布的原因 |
| --- | --- | --- |
${PLANNED.map((p) => `| \`${p.path}\` | ${p.keyword} | ${p.reason} |`).join('\n')}

\`/blog/\` 及其子路径目前 301 到 \`/course/\`（见 \`public/_redirects\`）。

## 词族与承接页面

| 词族 | 示例查询 | 承接页面 |
| --- | --- | --- |
| 品牌 | mihomo、Mihomo 内核、Clash Meta 内核 | \`/\`、\`/course/what-is-mihomo/\`、\`/versions/legacy/\` |
| 官方入口 | Mihomo 官网、Mihomo GitHub | \`/official-links/\` |
| 下载 | mihomo 下载、Windows / macOS / Linux / Android、amd64、arm64 | \`/download/\` 及各平台子页 |
| 版本 | mihomo 最新版、更新、回退 | \`/versions/\`、\`/course/update-backup/\` |
| 客户端 | Clash Verge Rev、Clash Party（Mihomo Party）、CMFA、Web UI | \`/clients/\` 及各子页 |
| 教程 | mihomo 教程、怎么用、命令行、systemd、订阅导入 | \`/course/\` 及各子页 |
| 配置 | config.yaml、YAML、DNS、TUN、规则、代理组、providers、fake-ip、覆写 | \`/config/\` 及各子页 |
| 工具 | YAML 校验、规则匹配、配置对比、配置模板 | \`/lab/\` 各页、\`/templates/\` |
| 问题 | 配置报错、端口占用、规则不生效、TUN 启动失败、DNS 故障、订阅更新失败 | \`/troubleshooting/\` 及各子页 |
| 延伸 | Mihomo 机场、Mihomo 订阅 | \`/subscription/\`（含推广链接，不承接核心词） |

## 相邻页面的分工

| 容易重叠的一组 | 分工 |
| --- | --- |
| \`/config/dns/\` 与 \`/troubleshooting/dns/\` | 前者讲字段与解析路径，后者讲现象与排查；互相链接，不互相复述 |
| \`/config/tun/\` 与 \`/troubleshooting/tun/\` | 前者讲字段、权限与验证顺序，后者讲启动失败的四类原因 |
| \`/config/rules/\`、\`/lab/rule-match/\` 与 \`/troubleshooting/rule-not-matched/\` | 手册讲语法与顺序，工具做离线模拟，排错页讲核对顺序 |
| \`/config/yaml/\`、\`/lab/yaml-check/\` 与 \`/troubleshooting/config-error/\` | 手册讲语法，工具做检查，排错页区分语法、语义与路径三类错误 |
| \`/download/\` 与 \`/official-links/\` | 前者承接“下载”，后者承接“官网 / GitHub”这类寻址意图 |
| \`/clients/\` 与 \`/clients/compatibility/\` | 前者是选型入口，后者是逐项对比与迁移差异 |
| \`/versions/\` 与 \`/versions/legacy/\` | 前者是当前版本数据，后者是旧名称与迁移 |
| \`/course/update-backup/\` 与 \`/config/override/\` | 前者讲内核与客户端的升级回退，后者讲配置层面的改动如何不被覆盖 |
`;
await writeFile(path.join(ROOT, 'docs', 'KEYWORD-MAP.md'), keywordMap, 'utf8');

// ---------- COURSE-MAP ----------
const label = (p) => LABELS[p] ?? byPath.get(p)?.h1 ?? p;
let courseMd = `# 课程地图

> 本文件由 \`scripts/gen-docs.mjs\` 根据实际页面生成（${today}），请勿手改；课程顺序在 \`src/data/site.ts\` 的 \`COURSE\` 中维护。

- 主线 ${COURSE.reduce((n, l) => n + l.lessons.length, 0)} 课，分 ${COURSE.length} 级；选修 ${COURSE.reduce((n, l) => n + (l.electives?.length ?? 0), 0)} 课。
- “时间”是编辑估算的阅读时间（分钟），不含动手练习，也不是统计数据。
- 每课页面由布局统一渲染：学习目标、先修、适用版本与核验程度、正文、知识检查、来源、上一课 / 下一课。
- 正文骨架（概念 → 最小示例或字段速查 → 原创的表格或错误样本 → 动手步骤 → 预期结果 → 常见错误 → 恢复与回退）见 \`docs/CONTENT-GUIDE.md\`。
- 核验程度：source＝对照上游文档与源码；concept＝概念说明。**没有任何一课做过启动运行或联网测试**；实际执行过的只有 \`-v\` 与三份演示模板的 \`-t\`（见 \`docs/CONFIG-VERIFICATION.md\`）。

`;
let seq = 0;
for (const lv of COURSE) {
  const minutes = lv.lessons.reduce((n, p) => n + (byPath.get(p)?.duration ?? 0), 0);
  courseMd += `## ${lv.id} ${lv.name}\n\n${lv.summary}（${lv.lessons.length} 课，约 ${minutes} 分钟）\n\n`;
  courseMd += '| # | 课 | URL | 时间 | 先修 | 目标数 | 检查题 | 正文汉字 | 核验 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n';
  for (const p of lv.lessons) {
    const info = byPath.get(p);
    if (!info) throw new Error(`课程地图引用了不存在的页面 ${p}`);
    seq += 1;
    courseMd += `| ${seq} | ${label(p)} | \`${p}\` | ${info.duration ?? '—'} | ${info.prereqs.map(label).join('、') || '—'} | ${info.goals.length || '—'} | ${info.quiz ?? '见页面'} | ${info.words ?? '—'} | ${info.verify} |\n`;
  }
  if (lv.electives?.length) {
    courseMd += `\n选修：${lv.electives.map((p) => `${label(p)}（\`${p}\`，约 ${byPath.get(p)?.duration ?? '—'} 分钟）`).join('、')}\n`;
  }
  courseMd += '\n';
}
courseMd += `## 两条路线

| 路线 | 可以跳过的课 |
| --- | --- |
| 图形客户端用户 | L2 中的各平台内核页、命令行、systemd |
| 独立内核用户 | L2 中的各客户端页 |

L3 至 L5 对两条路线相同：配置字段对两者都适用，只是修改配置的入口不同。课程不强迫普通用户安装独立内核。

## 结业实验

位于 \`/lab/\`：本地 YAML 检查 → 用所装版本的内核做配置检查 → 无凭据试运行（最小配置，只有 \`MATCH,DIRECT\`）→ 观察一条发往自有或授权地址的请求 → 回退。每一步写明“证明了什么 / 没有证明什么”，语法通过不能代替内核检查，内核检查通过不能代替真实连接的验证。

## 不在课程主线内的页面

| 页面 | URL | 说明 |
| --- | --- | --- |
${pages
  .filter((p) => !COURSE.some((l) => l.lessons.includes(p.path) || l.electives?.includes(p.path)) && p.path !== '/')
  .map((p) => `| ${label(p.path)} | \`${p.path}\` | ${p.section === 'troubleshooting' ? '排错专题，由排错总览进入' : p.section === 'lab' || p.section === 'templates' ? '工具与素材' : p.section === 'support' ? '支撑页面' : '参考页面'} |`)
  .join('\n')}
`;
await writeFile(path.join(ROOT, 'docs', 'COURSE-MAP.md'), courseMd, 'utf8');
console.log(`已生成 docs/KEYWORD-MAP.md（${pages.length} 个页面）与 docs/COURSE-MAP.md（${seq} 课）`);
