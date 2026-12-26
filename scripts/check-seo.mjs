#!/usr/bin/env node
/**
 * 构建产物（dist/）的 SEO 一致性检查。只读文件，不联网。
 *
 * 每个 HTML 页面：<html lang>、唯一 <title>、唯一 meta description、唯一 <h1>、自引用 HTTPS canonical、
 * 标题层级不跳级、JSON-LD 可解析、OG 图片、图片 alt、没有内联可执行脚本（配合 CSP）。
 * 全站：title / description / h1 互不重复；sitemap 与可索引页面一一对应；noindex 页面不在 sitemap；
 * robots.txt 指向 sitemap；404.html 存在；RSS 可读。
 *
 * 用法：npm run build && node scripts/check-seo.mjs [--json]
 */
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ORIGIN = 'https://mihomo.blog';
const AS_JSON = process.argv.includes('--json');

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith('.html')) yield full;
  }
}

const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'");
const stripTags = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const all = (html, re) => [...html.matchAll(re)];
const attr = (tag, name) => new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((v) => v !== undefined);

function toUrlPath(file) {
  const rel = path.relative(DIST, file).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

async function main() {
  if (!existsSync(DIST)) {
    console.error('找不到 dist/，请先运行 npm run build');
    process.exit(2);
  }
  const pages = [];
  const problems = [];
  const warn = [];
  const bad = (page, msg) => problems.push(`${page}  ${msg}`);

  for await (const file of htmlFiles(DIST)) {
    const html = await readFile(file, 'utf8');
    const urlPath = toUrlPath(file);
    const head = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? '';
    const p = { path: urlPath, file };

    p.lang = /<html[^>]*\slang="([^"]+)"/i.exec(html)?.[1];
    if (p.lang !== 'zh-CN') bad(urlPath, `html lang 应为 zh-CN，实际为 ${p.lang}`);

    const titles = all(head, /<title[^>]*>([\s\S]*?)<\/title>/gi);
    if (titles.length !== 1) bad(urlPath, `<title> 数量为 ${titles.length}，应为 1`);
    p.title = titles[0] ? decode(titles[0][1].trim()) : '';
    if (p.title.length < 8) bad(urlPath, 'title 过短');
    if (p.title.length > 48) warn.push(`${urlPath}  title 较长（${p.title.length} 字）：${p.title}`);

    const metas = all(head, /<meta\s[^>]*>/gi).map((m) => m[0]);
    const metaBy = (key, val) => metas.filter((m) => attr(m, key) === val);
    const desc = metaBy('name', 'description');
    if (desc.length !== 1) bad(urlPath, `meta description 数量为 ${desc.length}，应为 1`);
    p.description = desc[0] ? decode(attr(desc[0], 'content') ?? '') : '';
    if (p.description.length < 50 || p.description.length > 160) bad(urlPath, `description 长度 ${p.description.length}，应在 50–160 之间`);
    if (metaBy('name', 'keywords').length) bad(urlPath, '不应输出 meta keywords');

    const robots = metaBy('name', 'robots')[0];
    p.noindex = Boolean(robots && /noindex/i.test(attr(robots, 'content') ?? ''));

    const canon = all(head, /<link\s[^>]*rel="canonical"[^>]*>/gi).map((m) => attr(m[0], 'href'));
    if (canon.length !== 1) bad(urlPath, `canonical 数量为 ${canon.length}，应为 1`);
    p.canonical = canon[0];
    if (!p.noindex && p.canonical !== ORIGIN + urlPath) bad(urlPath, `canonical 应为 ${ORIGIN + urlPath}，实际为 ${p.canonical}`);

    const h1s = all(html, /<h1[^>]*>([\s\S]*?)<\/h1>/gi).map((m) => stripTags(m[1]));
    if (h1s.length !== 1) bad(urlPath, `<h1> 数量为 ${h1s.length}，应为 1`);
    p.h1 = h1s[0] ?? '';

    // 标题层级：不允许向下跳级（h2 → h4）
    const levels = all(html, /<h([1-6])[\s>]/gi).map((m) => Number(m[1]));
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] - levels[i - 1] > 1) {
        bad(urlPath, `标题层级跳级：h${levels[i - 1]} 之后直接出现 h${levels[i]}`);
        break;
      }
    }
    if (levels[0] !== 1) bad(urlPath, '第一个标题不是 h1');

    for (const prop of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
      if (metaBy('property', prop).length !== 1) bad(urlPath, `缺少或重复 ${prop}`);
    }
    const ogImage = attr(metaBy('property', 'og:image')[0] ?? '', 'content');
    if (ogImage && !existsSync(path.join(DIST, new URL(ogImage).pathname))) bad(urlPath, `og:image 指向的文件不存在：${ogImage}`);
    if (metaBy('name', 'twitter:card').length !== 1) bad(urlPath, '缺少 twitter:card');
    if (!metas.some((m) => attr(m, 'name') === 'viewport')) bad(urlPath, '缺少 viewport');

    // JSON-LD
    p.ldTypes = [];
    for (const m of all(html, /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const data = JSON.parse(m[1]);
        if (data['@context'] !== 'https://schema.org') bad(urlPath, 'JSON-LD 缺少 @context');
        p.ldTypes.push(data['@type']);
        if (data['@type'] === 'BreadcrumbList') {
          const last = data.itemListElement.at(-1);
          if (last.item !== ORIGIN + urlPath) bad(urlPath, `面包屑最后一项应指向本页，实际为 ${last.item}`);
        }
        if (data['@type'] === 'FAQPage') {
          // 结构化数据里的每个问题都必须在页面上可见
          const visible = stripTags(html.replace(/<script[\s\S]*?<\/script>/gi, ''));
          for (const q of data.mainEntity) if (!visible.includes(q.name.replace(/\s+/g, ' ').trim())) bad(urlPath, `FAQPage 中的问题在页面上不可见：${q.name}`);
        }
        if (JSON.stringify(data).match(/aggregateRating|"review"|ratingValue/)) bad(urlPath, 'JSON-LD 不应包含评分或评价');
      } catch (e) {
        bad(urlPath, `JSON-LD 无法解析：${e.message}`);
      }
    }
    if (!p.noindex && p.ldTypes.length === 0) bad(urlPath, '没有 JSON-LD');

    // 内联可执行脚本（CSP 为 script-src 'self'）
    for (const m of all(html, /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
      const tag = m[1] ?? '';
      if (/type="application\/ld\+json"/.test(tag)) continue;
      if (!/\ssrc=/.test(tag) && m[2].trim() !== '') bad(urlPath, '存在内联可执行脚本，会被 CSP 拦截');
    }
    for (const m of all(html, /<img\s[^>]*>/gi)) if (attr(m[0], 'alt') === undefined) bad(urlPath, `图片缺少 alt：${m[0].slice(0, 80)}`);
    if (/\son[a-z]+="/i.test(html.replace(/<script[\s\S]*?<\/script>/gi, ''))) bad(urlPath, '存在内联事件处理属性，会被 CSP 拦截');

    p.words = stripTags((/<main[\s\S]*<\/main>/i.exec(html)?.[0] ?? '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<pre[\s\S]*?<\/pre>/gi, '')).replace(/[^\u4e00-\u9fff]/g, '').length;
    pages.push(p);
  }

  // ---- 全站唯一性 ----
  const indexable = pages.filter((p) => !p.noindex);
  for (const field of ['title', 'description', 'h1']) {
    const seen = new Map();
    for (const p of indexable) {
      const key = p[field];
      if (seen.has(key)) problems.push(`${p.path}  ${field} 与 ${seen.get(key)} 重复：${key}`);
      else seen.set(key, p.path);
    }
  }
  for (const p of indexable) if (p.words < 300 && p.path !== '/') warn.push(`${p.path}  正文汉字数偏少（${p.words}）`);

  // ---- sitemap ----
  const sitemapFile = path.join(DIST, 'sitemap.xml');
  let sitemapCount = 0;
  if (!existsSync(sitemapFile)) problems.push('缺少 sitemap.xml');
  else {
    const xml = await readFile(sitemapFile, 'utf8');
    const entries = all(xml, /<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g).map((m) => ({ loc: m[1], lastmod: m[2] }));
    sitemapCount = entries.length;
    const locs = new Set(entries.map((e) => e.loc));
    if (locs.size !== entries.length) problems.push('sitemap.xml 中有重复地址');
    const byUrl = new Map(pages.map((p) => [ORIGIN + p.path, p]));
    for (const e of entries) {
      const p = byUrl.get(e.loc);
      if (!e.loc.startsWith(ORIGIN + '/')) problems.push(`sitemap 地址不是 HTTPS 规范域名：${e.loc}`);
      if (!p) problems.push(`sitemap 中的地址在构建产物里不存在：${e.loc}`);
      else if (p.noindex) problems.push(`sitemap 包含了 noindex 页面：${e.loc}`);
      else if (p.canonical !== e.loc) problems.push(`sitemap 地址与页面 canonical 不一致：${e.loc}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.lastmod)) problems.push(`sitemap lastmod 格式错误：${e.loc} ${e.lastmod}`);
      else if (e.lastmod > new Date().toISOString().slice(0, 10)) problems.push(`sitemap lastmod 在未来：${e.loc} ${e.lastmod}`);
    }
    for (const p of indexable) if (!locs.has(ORIGIN + p.path)) problems.push(`可索引页面不在 sitemap 中：${p.path}`);
  }

  // ---- robots / 404 / rss ----
  const robotsFile = path.join(DIST, 'robots.txt');
  if (!existsSync(robotsFile)) problems.push('缺少 robots.txt');
  else {
    const txt = await readFile(robotsFile, 'utf8');
    if (!txt.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) problems.push('robots.txt 没有指向 sitemap');
    if (/^Disallow:\s*\/\s*$/m.test(txt)) problems.push('robots.txt 屏蔽了全站');
    if (/Disallow:\s*\/search/.test(txt)) problems.push('robots.txt 屏蔽了 /search/，搜索引擎将读不到其中的 noindex 指令');
  }
  const notFound = pages.find((p) => p.path === '/404.html');
  if (!notFound) problems.push('缺少 404.html');
  else if (!notFound.noindex) problems.push('404.html 应为 noindex');
  const search = pages.find((p) => p.path === '/search/');
  if (search && !search.noindex) problems.push('/search/ 应为 noindex');
  const rssFile = path.join(DIST, 'rss.xml');
  if (!existsSync(rssFile)) problems.push('缺少 rss.xml');
  else if (all(await readFile(rssFile, 'utf8'), /<item>/g).length === 0) problems.push('rss.xml 没有条目');
  for (const f of ['_headers', '_redirects', 'favicon.svg', 'og.png', 'theme-init.js']) if (!existsSync(path.join(DIST, f))) problems.push(`缺少 ${f}`);

  const summary = {
    checkedAt: new Date().toISOString(),
    htmlPages: pages.length,
    indexable: indexable.length,
    noindex: pages.filter((p) => p.noindex).map((p) => p.path),
    sitemapUrls: sitemapCount,
    problems: problems.length,
    warnings: warn.length,
  };
  if (AS_JSON) {
    console.log(JSON.stringify({ summary, problems, warnings: warn, pages: pages.map(({ file: _file, ...rest }) => rest) }, null, 2));
  } else {
    console.log(`HTML 页面 ${summary.htmlPages} 个：可索引 ${summary.indexable}，noindex ${summary.noindex.length}（${summary.noindex.join('、')}）`);
    console.log(`sitemap.xml 地址 ${sitemapCount} 个`);
    const ld = {};
    for (const p of pages) for (const t of p.ldTypes) ld[t] = (ld[t] ?? 0) + 1;
    console.log('JSON-LD 类型分布：' + Object.entries(ld).map(([k, v]) => `${k}×${v}`).join('，'));
    if (warn.length) console.log(`\n提醒（${warn.length}）：\n` + warn.map((w) => '  · ' + w).join('\n'));
    if (problems.length) console.log(`\n问题（${problems.length}）：\n` + problems.map((w) => '  ✖ ' + w).join('\n'));
    else console.log('\n✔ 未发现 SEO 一致性问题');
  }
  process.exit(problems.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
