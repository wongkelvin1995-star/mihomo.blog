import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { getAllPages } from '../lib/pages';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** RSS：按更新日期列出课程、手册与排错页面，供订阅更新使用。 */
export const GET: APIRoute = async () => {
  const pages = (await getAllPages())
    .filter((p) => p.section !== 'home' && p.section !== 'support')
    .sort((a, b) => b.updated.localeCompare(a.updated) || a.path.localeCompare(b.path));
  const latest = pages[0]?.updated ?? SITE.checkedAt;
  const items = pages
    .map(
      (p) => `    <item>
      <title>${esc(p.h1)}</title>
      <link>${SITE.url}${p.path}</link>
      <guid isPermaLink="true">${SITE.url}${p.path}</guid>
      <pubDate>${new Date(p.updated + 'T00:00:00Z').toUTCString()}</pubDate>
      <description>${esc(p.description)}</description>
    </item>`,
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(SITE.name)}</title>
    <link>${SITE.url}/</link>
    <atom:link href="${SITE.url}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${esc(SITE.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date(latest + 'T00:00:00Z').toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
