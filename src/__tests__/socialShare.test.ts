import { describe, expect, it } from 'vitest';
import {
  FALLBACK_ARTICLES,
  FALLBACK_PUBLIC_BUNDLE,
  FALLBACK_TOUR,
} from '../data/publicContentFallback';
import {
  buildArticleSharePayload,
  buildFacebookShareUrl,
  buildItinerarySharePayload,
  buildSacredSiteSharePayload,
  buildTelegramShareUrl,
  buildVietnameseShareClipboardText,
  getCanonicalShareUrl,
} from '../lib/socialShare';

describe('socialShare Vietnamese 1-tap sharing helpers', () => {
  it('builds canonical duongvedatphat.org URLs cleanly', () => {
    expect(getCanonicalShareUrl('/#lich-trinh')).toBe('https://duongvedatphat.org/#lich-trinh');
    expect(getCanonicalShareUrl('cam-nang/test')).toBe('https://duongvedatphat.org/cam-nang/test');
    expect(getCanonicalShareUrl('https://duongvedatphat.org/lich-trinh-pdf')).toBe(
      'https://duongvedatphat.org/lich-trinh-pdf'
    );
  });

  it('builds Spring 2027 itinerary share payload with dates, 28M VND price, and coordinator phone', () => {
    const payload = buildItinerarySharePayload(FALLBACK_TOUR, {
      path: '/#lich-trinh',
      meta: FALLBACK_PUBLIC_BUNDLE.itinerary_meta,
    });
    expect(payload.url).toBe('https://duongvedatphat.org/#lich-trinh');
    expect(payload.title).toContain('02/03 – 14/03/2027');
    expect(payload.text).toContain('28.000.000 VNĐ');
    expect(payload.text).toContain('25/01 – 07/02 Đinh Mùi');
    expect(payload.text).toContain('0388 770 353');

    const fbUrl = buildFacebookShareUrl(payload);
    expect(fbUrl).toContain('https://www.facebook.com/sharer/sharer.php?');
    expect(fbUrl).toContain(encodeURIComponent('https://duongvedatphat.org/#lich-trinh'));

    const tgUrl = buildTelegramShareUrl(payload);
    expect(tgUrl).toContain('https://t.me/share/url?');
    expect(tgUrl).toContain(encodeURIComponent('https://duongvedatphat.org/#lich-trinh'));

    const clip = buildVietnameseShareClipboardText(payload);
    expect(clip).toContain('Xem chi tiết tại: https://duongvedatphat.org/#lich-trinh');
  });

  it('builds article and sacred site payloads pointing to canonical SEO routes', () => {
    const artPayload = buildArticleSharePayload(FALLBACK_ARTICLES[0]);
    expect(artPayload.url).toBe(
      `https://duongvedatphat.org/cam-nang/${encodeURIComponent(FALLBACK_ARTICLES[0].slug)}`
    );
    expect(artPayload.title).toContain(FALLBACK_ARTICLES[0].title);

    const sitePayload = buildSacredSiteSharePayload(FALLBACK_PUBLIC_BUNDLE.holy_sites[0]);
    expect(sitePayload.url).toBe('https://duongvedatphat.org/thanh-tich/bo-de-dao-trang');
    expect(sitePayload.text).toContain('Ngày 01, 02, 03 & 11');
  });
});
