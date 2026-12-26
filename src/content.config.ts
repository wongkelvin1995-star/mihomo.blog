import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * 全站 Markdown 正文集合。文件路径即 URL：
 *   src/content/docs/config/rules.md      -> /config/rules/
 *   src/content/docs/config/dns/index.md  -> /config/dns/
 * 字段说明见 docs/CONTENT-GUIDE.md。
 */
const docs = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/docs',
    generateId: ({ entry }) =>
      entry
        .replace(/\\/g, '/')
        .replace(/\.md$/, '')
        .replace(/(^|\/)index$/, ''),
  }),
  schema: z.object({
    /** <title>，不含站名后缀，各页唯一 */
    title: z.string().min(8).max(48),
    /** 页面唯一 H1 */
    h1: z.string().min(6).max(48),
    /** meta description，针对本页意图 */
    description: z.string().min(50).max(150),
    section: z.enum(['download', 'clients', 'course', 'config', 'troubleshooting', 'versions', 'support']),
    /** 本页承担的主要搜索意图（仅用于内部关键词地图，不输出 meta keywords） */
    keyword: z.string(),
    priority: z.enum(['P0', 'P1', 'P2', 'support']),
    /** 预计学习时间（分钟），为编辑估算 */
    duration: z.number().int().positive().optional(),
    /** 先修页面的站内路径，如 /course/what-is-mihomo/ */
    prereqs: z.array(z.string().startsWith('/')).default([]),
    /** 学习目标 */
    goals: z.array(z.string()).default([]),
    /** 适用版本说明 */
    applies: z.string().default('Mihomo v1.19.35（稳定版）'),
    /**
     * 核验程度：
     *  source   已对照上游文档或源码核验，未做真实联网测试
     *  syntax   示例只做过 YAML 语法验证，未用内核执行
     *  concept  概念说明，没有可执行内容
     */
    verify: z.enum(['source', 'syntax', 'concept']),
    /** data/sources.json 中的 sourceId */
    sources: z.array(z.string()).min(1),
    checkedAt: z.coerce.date(),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    /** 相关页面的站内路径 */
    related: z.array(z.string().startsWith('/')).default([]),
    /** 知识检查题 */
    quiz: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    /** 页面内可见 FAQ（同时输出 FAQPage 结构化数据） */
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    /** 在正文前渲染某平台的已核验内核资产表：windows / darwin / linux / android */
    assets: z.enum(['windows', 'darwin', 'linux', 'android']).optional(),
    /** 在正文前渲染某客户端的已核验事实卡：data/clients.json 中的 id */
    client: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { docs };
