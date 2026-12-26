#!/usr/bin/env node
/**
 * 链接检查。
 *
 * 默认（不联网）：检查 dist/ 里所有站内链接是否指向存在的页面或文件、锚点是否存在、
 *   站内地址是否以斜杠结尾、是否存在没有任何页面链接到的孤立页面，并检查 _redirects 的目标是否存在。
 * --external（联网）：对全部站外链接发起 HEAD 请求（必要时退回只取首字节的 GET），
 *   记录状态码与最终跳转目标；超时单独列出。不下载任何文件正文。
 *
 * 用法：
 *   node scripts/check-links.mjs
 *   node scripts/check-links.mjs --external [--report qa-artifacts/link-report.json]
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ORIGIN = 'https://mihomo.blog';
const EXTERNAL = process.argv.includes('--external');
const reportArg = process.argv.indexOf('--report');
const REPORT = reportArg > 0 ? path.resolve(process.argv[reportArg + 1]) : path.join(ROOT, 'qa-artifacts', 'link-report.json');

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const toUrlPath = (file) => {
  const rel = path.relative(DIST, file).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  return rel.endsWith('/index.html') ? '/' + rel.slice(0, -'index.html'.length) : '/' + rel;
};

async function main() {
  if (!existsSync(DIST)) {
    console.error('找不到 dist/，请先运行 npm run build');
    process.exit(2);
  }
  const files = new Set();
  const pages = new Map(); // urlPath -> { ids:Set, links:[] , noindex }
  for await (const file of walk(DIST)) {
    const urlPath = toUrlPath(file);
    files.add(urlPath);
    if (!file.endsWith('.html')) continue;
    const html = await readFile(file, 'utf8');
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])));
    const links = [...html.matchAll(/<a\s[^>]*?href="([^"]*)"[^>]*>/g)].map((m) => ({ href: decode(m[1]), tag: m[0] }));
    const assets = [...html.matchAll(/<(?:link|script|img)\s[^>]*?(?:href|src)="([^"]*)"/g)].map((m) => decode(m[1]));
    pages.set(urlPath, { ids, links, assets, noindex: /<meta name="robots" content="noindex/.test(html) });
  }

  const problems = [];
  const inbound = new Map([...pages.keys()].map((p) => [p, new Set()]));
  const external = new Map(); // url -> Set(pages)
  let internalCount = 0;
  const sponsored = new Set(JSON.parse(await readFile(path.join(ROOT, 'data', 'providers.json'), 'utf8')).providers.map((p) => new URL(p.url).host));
  const SPONSORED_PAGES = new Set(['/', '/subscription/']);
  let sponsoredCount = 0;

  for (const [from, page] of pages) {
    for (const { href, tag } of page.links) {
      if (href === '' || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
      if (/^https?:\/\//.test(href) && !href.startsWith(ORIGIN + '/') && href !== ORIGIN) {
        if (!external.has(href)) external.set(href, new Set());
        external.get(href).add(from);
        // 只有在新窗口打开时才需要 noopener；同窗口打开的链接没有 opener 问题
        if (/target="_blank"/.test(tag) && !/rel="[^"]*noopener/.test(tag)) problems.push(`${from}  新窗口打开的站外链接缺少 rel="noopener"：${href}`);
        const isSponsored = sponsored.has(new URL(href).host);
        if (isSponsored) {
          sponsoredCount += 1;
          if (!/rel="sponsored nofollow noopener"/.test(tag)) problems.push(`${from}  推广链接缺少 rel="sponsored nofollow noopener"：${href}`);
          if (!SPONSORED_PAGES.has(from)) problems.push(`${from}  推广链接出现在不允许的页面：${href}`);
        } else if (/rel="[^"]*sponsored/.test(tag)) problems.push(`${from}  未登记的推广链接：${href}`);
        if (href.startsWith('http://')) problems.push(`${from}  站外链接使用了 http://：${href}`);
        continue;
      }
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith(ORIGIN)) {
        problems.push(`${from}  不认识的链接协议：${href}`);
        continue;
      }
      internalCount += 1;
      const url = new URL(href, ORIGIN + from);
      const target = decodeURIComponent(url.pathname);
      const hash = decodeURIComponent(url.hash.slice(1));
      if (href.startsWith(ORIGIN)) problems.push(`${from}  站内链接不应写成绝对地址：${href}`);
      if (url.search) problems.push(`${from}  站内链接不应带查询参数：${href}`);
      const isPage = pages.has(target);
      if (!isPage && !files.has(target)) {
        const hint = pages.has(target + '/') ? '（缺少结尾斜杠）' : '';
        problems.push(`${from}  链接指向不存在的地址${hint}：${href}`);
        continue;
      }
      if (isPage) {
        if (target !== from) inbound.get(target).add(from);
        if (hash && !pages.get(target).ids.has(hash)) problems.push(`${from}  锚点不存在：${href}`);
      }
    }
    for (const src of page.assets) {
      if (/^(https?:)?\/\//.test(src)) {
        if (!src.startsWith(ORIGIN)) problems.push(`${from}  页面加载了站外资源（CSP 会拦截）：${src}`);
        continue;
      }
      if (src.startsWith('data:')) continue;
      const target = decodeURIComponent(new URL(src, ORIGIN + from).pathname);
      if (!files.has(target)) problems.push(`${from}  引用的资源不存在：${src}`);
    }
  }

  // 孤立页面：可索引但没有任何其他页面链接到它
  for (const [p, from] of inbound) {
    const page = pages.get(p);
    if (page.noindex || p === '/') continue;
    if (from.size === 0) problems.push(`${p}  孤立页面：没有任何页面链接到它`);
  }

  // _redirects 目标必须存在
  const redirectsFile = path.join(DIST, '_redirects');
  let redirectCount = 0;
  if (existsSync(redirectsFile)) {
    for (const line of (await readFile(redirectsFile, 'utf8')).split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const [src, dst, code] = t.split(/\s+/);
      redirectCount += 1;
      if (!dst || !/^30[1278]$/.test(code ?? '')) problems.push(`_redirects 规则格式有误：${t}`);
      else if (dst.startsWith('/') && !pages.has(dst) && !files.has(dst)) problems.push(`_redirects 目标不存在：${src} → ${dst}`);
      if (src && pages.has(src.replace(/\*$/, ''))) problems.push(`_redirects 的来源与真实页面冲突：${src}`);
    }
  }

  const minInbound = [...inbound].filter(([p]) => !pages.get(p).noindex && p !== '/').sort((a, b) => a[1].size - b[1].size).slice(0, 5);
  console.log(`页面 ${pages.size} 个，站内链接 ${internalCount} 条，站外链接 ${external.size} 个（去重），重定向规则 ${redirectCount} 条，推广链接 ${sponsoredCount} 条`);
  console.log('入链最少的页面：' + minInbound.map(([p, s]) => `${p}（${s.size}）`).join('，'));

  let extFailed = 0;
  if (EXTERNAL) {
    const results = await checkExternal([...external.keys()]);
    const groups = { ok: [], redirected: [], failed: [], timeout: [] };
    for (const r of results) groups[r.outcome].push({ ...r, usedBy: [...external.get(r.url)].slice(0, 5) });
    extFailed = groups.failed.length;
    console.log(`\n站外链接实测：正常 ${groups.ok.length}，跳转后正常 ${groups.redirected.length}，失败 ${groups.failed.length}，超时 ${groups.timeout.length}`);
    for (const r of groups.failed) console.log(`  ✖ ${r.status ?? r.error}  ${r.url}  ← ${r.usedBy.join(', ')}`);
    for (const r of groups.timeout) console.log(`  ⏱ 超时  ${r.url}  ← ${r.usedBy.join(', ')}`);
    const hosts = {};
    for (const r of groups.redirected) {
      const key = `${new URL(r.url).host} → ${new URL(r.finalUrl).host}`;
      hosts[key] = (hosts[key] ?? 0) + 1;
    }
    if (groups.redirected.length) console.log('  跳转去向：' + Object.entries(hosts).map(([k, v]) => `${k} ×${v}`).join('；'));
    await mkdir(path.dirname(REPORT), { recursive: true });
    await writeFile(REPORT, JSON.stringify({ checkedAt: new Date().toISOString(), totals: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])), ...groups }, null, 2));
    console.log(`  明细已写入 ${path.relative(ROOT, REPORT)}`);
  }

  if (problems.length) console.log(`\n站内问题（${problems.length}）：\n` + problems.map((p) => '  ✖ ' + p).join('\n'));
  else console.log('\n✔ 站内链接、锚点、资源与重定向目标均正常，没有孤立页面');
  process.exit(problems.length || extFailed ? 1 : 0);
}

async function probe(url) {
  const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; link-check)', Accept: '*/*' };
  const attempt = async (method) => {
    const res = await fetch(url, {
      method,
      redirect: 'follow',
      headers: method === 'GET' ? { ...headers, Range: 'bytes=0-0' } : headers,
      signal: AbortSignal.timeout(20_000),
    });
    try {
      await res.body?.cancel();
    } catch {
      /* 只要状态码，不读取正文 */
    }
    return res;
  };
  try {
    let res = await attempt('HEAD');
    if ([400, 403, 404, 405, 429, 501].includes(res.status)) res = await attempt('GET');
    const ok = res.status >= 200 && res.status < 400;
    const finalUrl = res.url || url;
    const moved = new URL(finalUrl).host !== new URL(url).host || new URL(finalUrl).pathname !== new URL(url).pathname;
    return { url, status: res.status, finalUrl, outcome: ok ? (moved ? 'redirected' : 'ok') : 'failed' };
  } catch (err) {
    const timeout = err.name === 'TimeoutError' || err.name === 'AbortError';
    return { url, error: String(err.cause?.code ?? err.message), outcome: timeout ? 'timeout' : 'failed' };
  }
}

async function checkExternal(urls) {
  const results = [];
  const queue = [...urls];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const url = queue.shift();
      results.push(await probe(url));
      if (results.length % 40 === 0) console.log(`  …已检查 ${results.length}/${urls.length}`);
    }
  });
  await Promise.all(workers);
  return results.sort((a, b) => a.url.localeCompare(b.url));
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
