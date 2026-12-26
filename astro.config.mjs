import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

const TABLE_WRAP = '<div class="table-wrap" tabindex="0" role="region" aria-label="表格（内容较宽时可横向滚动）">';

/**
 * 构建完成后对生成的 HTML 做两处静态包裹（不依赖浏览器脚本，也不在加载后改动 DOM）：
 *  1. Markdown 生成的裸 <table> 包进可横向滚动、可键盘聚焦的容器，防止在手机上撑破页面；
 *  2. 每个 <pre> 包进 .code-holder，供“复制”按钮定位。
 * 手写页面里已经包好的表格（前面紧跟 .table-wrap）会被跳过。开发模式（astro dev）下不执行，
 * 此时由 global.css 里的 `.prose > table` 规则兜底。
 */
function wrapMarkdownBlocks() {
  const transform = (html) =>
    html
      .replace(/(<div class="table-wrap"[^>]*>\s*)?<table>([\s\S]*?)<\/table>/g, (match, wrapped, inner) =>
        wrapped ? match : `${TABLE_WRAP}<table>${inner}</table></div>`,
      )
      .replace(/(<div class="code-holder">\s*)?(<pre[\s>][\s\S]*?<\/pre>)/g, (match, wrapped, pre) => (wrapped ? match : `<div class="code-holder">${pre}</div>`));

  async function* htmlFiles(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) yield* htmlFiles(full);
      else if (entry.name.endsWith('.html')) yield full;
    }
  }

  return {
    name: 'wrap-markdown-blocks',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        let changed = 0;
        for await (const file of htmlFiles(fileURLToPath(dir))) {
          const before = await readFile(file, 'utf8');
          const after = transform(before);
          if (after !== before) {
            await writeFile(file, after, 'utf8');
            changed += 1;
          }
        }
        logger.info(`已在 ${changed} 个页面中静态包裹表格与代码块`);
      },
    },
  };
}

export default defineConfig({
  site: 'https://mihomo.blog',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  markdown: {
    // Astro 7 默认的 Markdown 处理器（Sätteri）；代码高亮使用内置 Shiki
    shikiConfig: { theme: 'github-dark-default', wrap: false },
  },
  integrations: [wrapMarkdownBlocks()],
  vite: {
    // 所有脚本输出为独立文件，配合 CSP 的 script-src 'self'
    build: { assetsInlineLimit: 0 },
  },
});
