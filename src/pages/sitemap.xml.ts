import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { getAllPages } from '../lib/pages';

/**
 * 站点地图：只包含可索引、返回 200 的规范地址（不含站内搜索与 404）。
 * lastmod 取自各页面登记的 updated，只有内容实质变化时才会改变，不随构建时间变动。
 */
export const GET: APIRoute = async () => {
  const pages = await getAllPages();
  const urls = pages
    .map((p) => `  <url>\n    <loc>${SITE.url}${p.path}</loc>\n    <lastmod>${p.updated}</lastmod>\n  </url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
