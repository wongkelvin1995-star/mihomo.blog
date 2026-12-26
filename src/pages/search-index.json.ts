import type { APIRoute } from 'astro';
import { LABELS, SECTIONS } from '../data/site';
import { getAllPages, getDocEntries, entryPath } from '../lib/pages';

/** 站内搜索用的静态索引：标题、描述、关键词、正文小标题与正文纯文本。构建时生成，浏览器在搜索页按需加载。 */
export const GET: APIRoute = async () => {
  const pages = await getAllPages();
  const docs = await getDocEntries();
  const headingsByPath = new Map<string, string[]>();
  const bodyByPath = new Map<string, string>();
  for (const d of docs) {
    const hs = [...(d.body ?? '').matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1]!.replace(/[`*]/g, '').trim());
    headingsByPath.set(entryPath(d.id), hs);
    // 正文纯文本（去掉 Markdown 标记），供全文检索
    bodyByPath.set(
      entryPath(d.id),
      (d.body ?? '')
        .replace(/```[a-z]*\n|```/g, ' ')
        .replace(/[#>*|_`\[\]()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase(),
    );
  }
  const index = pages.map((p) => ({
    u: p.path,
    t: p.h1,
    l: LABELS[p.path] ?? '',
    d: p.description,
    k: p.keyword,
    s: p.section === 'home' ? '首页' : SECTIONS[p.section].label,
    h: headingsByPath.get(p.path) ?? [],
    b: bodyByPath.get(p.path) ?? '',
  }));
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
