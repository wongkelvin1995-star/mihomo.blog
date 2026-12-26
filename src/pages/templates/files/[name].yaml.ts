import type { APIRoute, GetStaticPaths } from 'astro';
import { loadTemplates } from '../../../lib/templates';

/** 把 templates/ 目录下的 YAML 原样输出为可下载文件：/templates/files/<文件名>.yaml */
export const getStaticPaths: GetStaticPaths = async () => {
  const templates = await loadTemplates();
  return templates.map((t) => ({ params: { name: t.file.replace(/\.yaml$/, '') }, props: { content: t.content } }));
};

export const GET: APIRoute = ({ props }) =>
  new Response(props.content as string, {
    headers: { 'Content-Type': 'text/yaml; charset=utf-8' },
  });
