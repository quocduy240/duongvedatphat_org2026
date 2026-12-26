import { serializeSafeJsonLd, type SeoPageHeadMetadata } from '../domain/seo';

function upsertMetaTag(attrName: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string, extraAttr?: [string, string]): void {
  const selector = extraAttr
    ? `link[rel="${rel}"][${extraAttr[0]}="${extraAttr[1]}"]`
    : `link[rel="${rel}"]`;
  let link = document.head.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    if (extraAttr) {
      link.setAttribute(extraAttr[0], extraAttr[1]);
    }
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Synchronizes document title, meta description, robots, OpenGraph/Twitter tags,
 * canonical & hreflang URLs, and JSON-LD structured data during client-side SPA navigation.
 */
export function applyClientSeo(meta: SeoPageHeadMetadata): void {
  if (typeof document === 'undefined') return;

  const robotsDirective =
    meta.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', robotsDirective);
  upsertMetaTag('property', 'og:locale', 'vi_VN');
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('property', 'og:type', meta.ogType);
  upsertMetaTag('property', 'og:image', meta.ogImage);
  upsertMetaTag('property', 'og:image:alt', meta.ogImageAlt || meta.title);
  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', meta.ogImage);
  upsertLinkTag('canonical', meta.canonicalUrl);
  upsertLinkTag('alternate', meta.canonicalUrl, ['hreflang', 'vi-VN']);

  // Replace managed JSON-LD scripts cleanly
  document.head
    .querySelectorAll('script[id^="dvdp-jsonld-"]')
    .forEach((existing) => existing.remove());

  meta.jsonLdBlocks.forEach((block, index) => {
    const script = document.createElement('script');
    script.id = `dvdp-jsonld-${index}`;
    script.type = 'application/ld+json';
    script.textContent = serializeSafeJsonLd(block);
    document.head.appendChild(script);
  });
}
