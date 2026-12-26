import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, Send, Share2 } from 'lucide-react';
import {
  buildFacebookShareUrl,
  buildTelegramShareUrl,
  buildVietnameseShareClipboardText,
  copyTextToClipboard,
  isWebShareSupported,
  type SharePayload,
} from '../lib/socialShare';

export interface SocialShareBarProps {
  payload: SharePayload;
  /** Heading displayed above or beside buttons */
  heading?: string;
  /** Subtitle displayed in card variant */
  subtitle?: string;
  /** Layout variant */
  variant?: 'card' | 'inline';
  /** Surface color theme */
  tone?: 'light' | 'dark';
  className?: string;
}

type ShareFeedbackState =
  | null
  | {
      kind: 'native' | 'link' | 'zalo' | 'messenger';
      message: string;
      openHref?: string;
      openLabel?: string;
    };

function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.6v3h2.6V21h3.3z" />
    </svg>
  );
}

function ZaloBadgeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <rect
        x="2"
        y="3"
        width="20"
        height="18"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M7.5 9.2h5.2l-5.2 5.8h5.3M15.8 9.2v5.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SocialShareBar({
  payload,
  heading = 'Chia sẻ nhanh đến quý đồng đạo & người thân',
  subtitle = 'Lan tỏa lịch trình và tư liệu Đất Phật chỉ với 1 chạm qua Zalo, Facebook, Messenger hoặc Telegram.',
  variant = 'card',
  tone = 'light',
  className = '',
}: SocialShareBarProps) {
  const [feedback, setFeedback] = useState<ShareFeedbackState>(null);
  const canNativeShare = isWebShareSupported();

  const facebookHref = buildFacebookShareUrl(payload);
  const telegramHref = buildTelegramShareUrl(payload);
  const clipboardPost = buildVietnameseShareClipboardText(payload);

  const showTempFeedback = (next: ShareFeedbackState, durationMs = 5500) => {
    setFeedback(next);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === next ? null : curr));
    }, durationMs);
  };

  const handleNativeShare = async () => {
    if (canNativeShare) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.text,
          url: payload.url,
        });
        showTempFeedback({
          kind: 'native',
          message: 'Đã mở bảng chia sẻ nhanh của thiết bị.',
        }, 3000);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    const ok = await copyTextToClipboard(clipboardPost);
    showTempFeedback({
      kind: 'link',
      message: ok
        ? 'Đã chép nội dung & đường dẫn sẵn sàng để dán chia sẻ.'
        : 'Vui lòng sao chép đường dẫn từ thanh địa chỉ trình duyệt.',
    });
  };

  const handleZaloShare = async () => {
    const copied = await copyTextToClipboard(clipboardPost);
    if (canNativeShare) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.text,
          url: payload.url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          if (copied) {
            showTempFeedback({
              kind: 'zalo',
              message: 'Đã chép sẵn tin mời & link. Quý vị chỉ cần dán vào nhóm Zalo.',
              openHref: 'https://chat.zalo.me/',
              openLabel: 'Mở Zalo',
            });
          }
          return;
        }
      }
    }
    showTempFeedback({
      kind: 'zalo',
      message: copied
        ? 'Đã sao chép tin mời chuẩn kèm link — dán trực tiếp vào tin nhắn hoặc nhóm Zalo.'
        : 'Mở Zalo và dán đường dẫn để gửi quý đồng đạo.',
      openHref: 'https://chat.zalo.me/',
      openLabel: 'Mở Zalo ngay',
    });
  };

  const handleMessengerShare = async () => {
    const copied = await copyTextToClipboard(clipboardPost);
    if (canNativeShare) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.text,
          url: payload.url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          if (copied) {
            showTempFeedback({
              kind: 'messenger',
              message: 'Đã chép sẵn nội dung & link để gửi qua Messenger.',
              openHref: 'https://www.messenger.com/',
              openLabel: 'Mở Messenger',
            });
          }
          return;
        }
      }
    }
    showTempFeedback({
      kind: 'messenger',
      message: copied
        ? 'Đã sao chép tin chuẩn kèm link — dán trực tiếp vào cuộc trò chuyện Messenger.'
        : 'Mở Messenger để gửi đường dẫn cho người thân.',
      openHref: 'https://www.messenger.com/',
      openLabel: 'Mở Messenger',
    });
  };

  const handleCopyLink = async () => {
    const copied = await copyTextToClipboard(payload.url);
    showTempFeedback(
      {
        kind: 'link',
        message: copied
          ? 'Đã sao chép đường dẫn chính thức.'
          : 'Không thể sao chép tự động, vui lòng chép từ thanh địa chỉ.',
      },
      3000
    );
  };

  const isDark = tone === 'dark';

  const baseButtonClass = isDark
    ? 'inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#FAF7F2]/25 bg-[#3B1210]/60 text-xs font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/15 transition-colors whitespace-nowrap'
    : 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] bg-white text-xs sm:text-sm font-medium text-[#2A1E17] hover:border-[#C9963B] hover:text-[#6E2220] transition-colors whitespace-nowrap';

  const primaryButtonClass = isDark
    ? 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#DFB262] text-[#3B1210] text-xs font-semibold hover:bg-[#E7C27D] transition-colors whitespace-nowrap'
    : 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs sm:text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap';

  const buttons = (
    <div className="flex flex-wrap items-center gap-2">
      {canNativeShare && (
        <button type="button" onClick={() => void handleNativeShare()} className={primaryButtonClass}>
          <Share2 className="w-4 h-4 shrink-0" />
          <span>Chia sẻ 1 chạm</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => void handleZaloShare()}
        className={canNativeShare ? baseButtonClass : primaryButtonClass}
        title="Sao chép nội dung chuẩn & chia sẻ qua Zalo"
      >
        <ZaloBadgeIcon className="w-4 h-4 shrink-0" />
        <span>Zalo</span>
      </button>

      <a
        href={facebookHref}
        target="_blank"
        rel="noopener noreferrer"
        className={baseButtonClass}
        title="Chia sẻ lên Facebook"
      >
        <FacebookIcon className="w-4 h-4 shrink-0" />
        <span>Facebook</span>
      </a>

      <button
        type="button"
        onClick={() => void handleMessengerShare()}
        className={baseButtonClass}
        title="Sao chép nội dung chuẩn & gửi qua Messenger"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span>Messenger</span>
      </button>

      <a
        href={telegramHref}
        target="_blank"
        rel="noopener noreferrer"
        className={baseButtonClass}
        title="Chia sẻ qua Telegram"
      >
        <Send className="w-3.5 h-3.5 shrink-0" />
        <span>Telegram</span>
      </a>

      <button
        type="button"
        onClick={() => void handleCopyLink()}
        className={baseButtonClass}
        title="Sao chép đường dẫn chính thức"
      >
        {feedback?.kind === 'link' ? (
          <>
            <Check className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#DFB262]' : 'text-[#2E5E3E]'}`} />
            <span>Đã chép link</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span>Chép link</span>
          </>
        )}
      </button>
    </div>
  );

  const feedbackBanner = feedback && (
    <div
      role="status"
      aria-live="polite"
      className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-xs ${
        isDark
          ? 'bg-[#3B1210] border border-[#DFB262]/40 text-[#F5EAD8]'
          : 'bg-[#FAF7F2] border border-[#C9963B]/60 text-[#3F2F26]'
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        <Check className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#DFB262]' : 'text-[#2E5E3E]'}`} />
        <span>{feedback.message}</span>
      </span>
      {feedback.openHref && feedback.openLabel && (
        <a
          href={feedback.openHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 font-semibold underline underline-offset-2 whitespace-nowrap ${
            isDark ? 'text-[#DFB262]' : 'text-[#6E2220] hover:text-[#965310]'
          }`}
        >
          <span>{feedback.openLabel}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );

  if (variant === 'inline') {
    return (
      <div className={className}>
        <div className="flex flex-wrap items-center gap-2.5">
          {heading && (
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                isDark ? 'text-[#E7DAC9]' : 'text-[#7A6A5F]'
              }`}
            >
              {heading}:
            </span>
          )}
          {buttons}
        </div>
        {feedbackBanner}
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border p-4 sm:p-5 ${
        isDark
          ? 'bg-[#4A1715] border-[#DFB262]/30 text-[#FAF7F2]'
          : 'bg-[#F2EBE0]/65 border-[#E4D9C8] text-[#2A1E17]'
      } ${className}`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <p
            className={`text-xs font-semibold tracking-wide inline-flex items-center gap-1.5 ${
              isDark ? 'text-[#DFB262]' : 'text-[#965310]'
            }`}
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>{heading}</span>
          </p>
          {subtitle && (
            <p
              className={`mt-1 text-xs sm:text-sm leading-relaxed ${
                isDark ? 'text-[#E7DAC9]' : 'text-[#57473D]'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
        <div className="shrink-0">{buttons}</div>
      </div>
      {feedbackBanner}
    </div>
  );
}

/**
 * Compact 1-tap share trigger for article cards in CamNangSection.
 * Uses native Web Share API on mobile (Zalo, Messenger, Facebook) and copies
 * rich Vietnamese text + canonical URL on desktop.
 */
export function QuickShareButton({
  payload,
  label = 'Chia sẻ',
}: {
  payload: SharePayload;
  label?: string;
}) {
  const [shared, setShared] = useState(false);

  const handleClick = async () => {
    if (isWebShareSupported()) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.text,
          url: payload.url,
        });
        setShared(true);
        window.setTimeout(() => setShared(false), 2400);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    const copied = await copyTextToClipboard(buildVietnameseShareClipboardText(payload));
    if (copied) {
      setShared(true);
      window.setTimeout(() => setShared(false), 2400);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      aria-label={`Chia sẻ nhanh: ${payload.title}`}
      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-xs font-medium text-[#57473D] hover:border-[#C9963B] hover:text-[#6E2220] transition-colors whitespace-nowrap shrink-0"
    >
      {shared ? (
        <>
          <Check className="w-3.5 h-3.5 text-[#2E5E3E]" />
          <span className="text-[#2E5E3E]">Đã chép tin</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
