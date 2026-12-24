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

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Synchronizes document title, meta description, OpenGraph/Twitter tags,
 * canonical URL, and JSON-LD structured data during client-side SPA navigation.
 */
export function applyClientSeo(meta: SeoPageHeadMetadata): void {
  if (typeof document === 'undefined') return;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('property', 'og:type', meta.ogType);
  upsertMetaTag('property', 'og:image', meta.ogImage);
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', meta.ogImage);
  upsertCanonicalLink(meta.canonicalUrl);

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
