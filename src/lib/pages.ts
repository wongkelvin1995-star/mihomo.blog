import { getCollection, type CollectionEntry } from 'astro:content';
import { COURSE_SEQUENCE, SECTIONS, STATIC_PAGES, type SectionKey } from '../data/site';

export type DocEntry = CollectionEntry<'docs'>;

export interface PageInfo {
  path: string;
  title: string;
  h1: string;
  description: string;
  section: SectionKey | 'home';
  keyword: string;
  priority: string;
  /** YYYY-MM-DD，仅在内容实质变化时更新 */
  updated: string;
  published: string;
  duration?: number;
  kind: 'md' | 'static';
}

export const ymd = (d: Date) => d.toISOString().slice(0, 10);
export const entryPath = (id: string) => `/${id}/`;

export async function getDocEntries(): Promise<DocEntry[]> {
  const all = await getCollection('docs');
  return all.filter((e) => !e.data.draft);
}

let cache: PageInfo[] | undefined;

/** 全站可索引页面（Markdown 页面 + 登记的静态页面），不含搜索页与 404。 */
export async function getAllPages(): Promise<PageInfo[]> {
  if (cache) return cache;
  const docs = await getDocEntries();
  const md: PageInfo[] = docs.map((e) => ({
    path: entryPath(e.id),
    title: e.data.title,
    h1: e.data.h1,
    description: e.data.description,
    section: e.data.section,
    keyword: e.data.keyword,
    priority: e.data.priority,
    updated: ymd(e.data.updated),
    published: ymd(e.data.published),
    duration: e.data.duration,
    kind: 'md',
  }));
  const stat: PageInfo[] = STATIC_PAGES.map((p) => ({
    path: p.path,
    title: p.title,
    h1: p.h1,
    description: p.description,
    section: p.section,
    keyword: p.keyword,
    priority: p.priority,
    updated: p.updated,
    published: p.updated,
    duration: p.duration,
    kind: 'static',
  }));
  const seen = new Set<string>();
  const merged = [...stat, ...md].filter((p) => {
    if (seen.has(p.path)) throw new Error(`页面路径重复：${p.path}（Markdown 与静态页面冲突）`);
    seen.add(p.path);
    return true;
  });
  cache = merged.sort((a, b) => a.path.localeCompare(b.path));
  return cache;
}

export async function pageMap(): Promise<Map<string, PageInfo>> {
  return new Map((await getAllPages()).map((p) => [p.path, p]));
}

const seqIndex = (path: string) => {
  const i = COURSE_SEQUENCE.indexOf(path);
  return i < 0 ? 999 : i;
};

/** 侧栏使用：同一栏目下的页面，栏目首页在最前，其余按课程顺序、再按路径排序。 */
export function sectionPages(all: PageInfo[], section: SectionKey | 'home'): PageInfo[] {
  if (section === 'home') return [];
  // 实验室与模板库互为工具与素材，侧栏合并展示
  const members: (SectionKey | 'home')[] = section === 'lab' || section === 'templates' ? ['lab', 'templates'] : [section];
  const root = SECTIONS[section].href;
  return all
    .filter((p) => members.includes(p.section))
    .sort((a, b) => {
      if (a.path === root) return -1;
      if (b.path === root) return 1;
      return seqIndex(a.path) - seqIndex(b.path) || a.path.localeCompare(b.path);
    });
}

/** 上一页/下一页：课程主线内按课程顺序，否则按栏目内顺序。 */
export function neighbors(all: PageInfo[], path: string, section: SectionKey | 'home') {
  const byPath = new Map(all.map((p) => [p.path, p]));
  const i = COURSE_SEQUENCE.indexOf(path);
  if (i >= 0) {
    return {
      inCourse: true,
      prev: i > 0 ? byPath.get(COURSE_SEQUENCE[i - 1]!) : undefined,
      next: i < COURSE_SEQUENCE.length - 1 ? byPath.get(COURSE_SEQUENCE[i + 1]!) : undefined,
    };
  }
  const list = sectionPages(all, section);
  const j = list.findIndex((p) => p.path === path);
  return {
    inCourse: false,
    prev: j > 0 ? list[j - 1] : undefined,
    next: j >= 0 && j < list.length - 1 ? list[j + 1] : undefined,
  };
}
