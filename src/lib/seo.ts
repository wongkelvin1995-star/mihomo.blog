import { SITE } from '../data/site';

export const absolute = (path: string) => new URL(path, SITE.url).href;

/** 浏览器标签页标题：标题较短时追加站名，较长时保持原样，避免在搜索结果中被截断。 */
export function fullTitle(title: string, isHome = false): string {
  if (isHome) return title;
  const suffix = `｜${SITE.shortName}`;
  return title.length + suffix.length <= 36 ? title + suffix : title;
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbLd(items: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absolute(c.path),
    })),
  };
}

const publisher = {
  '@type': 'Organization',
  name: SITE.name,
  url: SITE.url + '/',
  logo: { '@type': 'ImageObject', url: absolute('/icon-512.png') },
};

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    alternateName: SITE.shortName,
    url: SITE.url + '/',
    inLanguage: SITE.lang,
    description: SITE.description,
    publisher,
  };
}

export function webPageLd(opts: { path: string; title: string; description: string; updated: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: opts.title,
    description: opts.description,
    url: absolute(opts.path),
    inLanguage: SITE.lang,
    dateModified: opts.updated,
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url + '/' },
  };
}

export function articleLd(opts: {
  path: string;
  headline: string;
  description: string;
  published: string;
  updated: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.headline,
    description: opts.description,
    inLanguage: SITE.lang,
    datePublished: opts.published,
    dateModified: opts.updated,
    mainEntityOfPage: { '@type': 'WebPage', '@id': absolute(opts.path) },
    image: absolute('/og.png'),
    // 编辑身份：站长提供个人署名前统一为编辑组，不虚构个人作者
    author: { '@type': 'Organization', name: SITE.editor, url: absolute('/about/') },
    publisher,
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
