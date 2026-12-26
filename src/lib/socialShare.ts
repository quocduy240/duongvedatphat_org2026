import type {
  ArticleEntity,
  HolySiteEntity,
  ItineraryMetaEntity,
  TourEntity,
} from '../domain/entities';
import { getSacredSitePathByCode } from '../domain/seo';
import type { PublicArticleSummary } from './publicApi';

export const CANONICAL_PUBLIC_ORIGIN = 'https://duongvedatphat.org';

export interface SharePayload {
  /** Short headline used in Web Share API title & share bar heading */
  title: string;
  /** Vietnamese rich text summary copied to clipboard or passed to Telegram / Facebook quote */
  text: string;
  /** Canonical public URL on duongvedatphat.org */
  url: string;
}

/**
 * Resolves a canonical shareable URL pointing to duongvedatphat.org so links shared
 * on Zalo, Facebook, Messenger, and Telegram always display rich OpenGraph previews
 * and remain valid across devices.
 */
export function getCanonicalShareUrl(path: string, baseOrigin = CANONICAL_PUBLIC_ORIGIN): string {
  const cleanOrigin = baseOrigin.replace(/\/+$/, '') || CANONICAL_PUBLIC_ORIGIN;
  const trimmedPath = (path || '/').trim();
  if (/^https?:\/\//i.test(trimmedPath)) {
    return trimmedPath;
  }
  const normalizedPath = trimmedPath.startsWith('/') ? trimmedPath : `/${trimmedPath}`;
  return `${cleanOrigin}${normalizedPath}`;
}

export function buildFacebookShareUrl(payload: SharePayload): string {
  const params = new URLSearchParams({
    u: payload.url,
    quote: `${payload.title} — ${payload.text}`,
  });
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
}

export function buildTelegramShareUrl(payload: SharePayload): string {
  const params = new URLSearchParams({
    url: payload.url,
    text: `${payload.title}\n${payload.text}`,
  });
  return `https://t.me/share/url?${params.toString()}`;
}

/**
 * Formats a concise, respectful Vietnamese post + link ideal for pasting into Zalo groups,
 * family chats, or Messenger.
 */
export function buildVietnameseShareClipboardText(payload: SharePayload): string {
  return `${payload.title}\n\n${payload.text}\n\nXem chi tiết tại: ${payload.url}`;
}

function formatPriceShortVnd(priceVnd: number): string {
  return `${Math.floor(priceVnd).toLocaleString('vi-VN')} VNĐ`;
}

export function buildItinerarySharePayload(
  tour: Pick<
    TourEntity,
    | 'title'
    | 'solar_dates_label'
    | 'lunar_dates_label'
    | 'price_vnd'
    | 'coordinator_name'
    | 'coordinator_phone'
  >,
  options?: {
    path?: string;
    meta?: Pick<ItineraryMetaEntity, 'program_badge'>;
  }
): SharePayload {
  const path = options?.path || '/#lich-trinh';
  const badge = options?.meta?.program_badge || 'Đầu Xuân Đinh Mùi 2027 · 12 Ngày Hành Hương';
  const title = `${tour.title} (${tour.solar_dates_label})`;
  const text = [
    `${badge}`,
    `• Thời gian: ${tour.solar_dates_label} (${tour.lunar_dates_label})`,
    `• Chiêm bái Tứ Động Tâm: Bồ Đề Đạo Tràng, Câu Thi Na, Lâm Tỳ Ni (Nepal) & Vườn Lộc Uyển`,
    `• Trọn gói: ${formatPriceShortVnd(tour.price_vnd)} / người (cơm chay Việt đoàn tự nấu, Visa Ấn Độ 1 năm & Nepal)`,
    `• Liên hệ & Zalo: ${tour.coordinator_name} · ${tour.coordinator_phone}`,
  ].join('\n');

  return {
    title,
    text,
    url: getCanonicalShareUrl(path),
  };
}

export function buildArticleSharePayload(
  article: Pick<ArticleEntity | PublicArticleSummary, 'slug' | 'title' | 'excerpt' | 'source_channel'>
): SharePayload {
  const channel = article.source_channel?.trim() || 'Đường Về Đất Phật';
  const title = `${article.title} — Đường Về Đất Phật`;
  const text = `${article.excerpt}\n(Tư liệu Cẩm nang hành hương · ${channel})`;
  return {
    title,
    text,
    url: getCanonicalShareUrl(`/cam-nang/${encodeURIComponent(article.slug)}`),
  };
}

export function buildSacredSiteSharePayload(
  site: Pick<HolySiteEntity, 'code' | 'name' | 'meaning' | 'location' | 'short_desc' | 'itinerary_days_label'>
): SharePayload {
  const title = `${site.name} (${site.meaning}) — Hành Hương Tứ Động Tâm`;
  const text = `${site.short_desc} (${site.location} · Lịch trình đoàn: ${site.itinerary_days_label}).`;
  return {
    title,
    text,
    url: getCanonicalShareUrl(getSacredSitePathByCode(site.code)),
  };
}

export function isWebShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
  return false;
}
