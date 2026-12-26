import { useEffect, useState } from 'react';
import { LotusMark } from './BuddhistMotifs';

interface EditorialCoverImageProps {
  thumbnailUrl: string | null | undefined;
  youtubeVideoId: string | null | undefined;
  title: string;
  brandStamp?: boolean;
  hoverZoom?: boolean;
  priority?: boolean;
  className?: string;
}

/**
 * Branded editorial photograph frame with deterministic fallback chain:
 * 1) Bespoke Đường Về Đất Phật editorial cover (`thumbnailUrl`)
 * 2) YouTube thumbnail fallback (`i.ytimg.com`) if primary fails
 * 3) Rich saffron-maroon archival poster with LotusMark if all network images fail
 *
 * Includes a restrained Đường Về Đất Phật archival corner signature for cohesive brand identity.
 */
export function EditorialCoverImage({
  thumbnailUrl,
  youtubeVideoId,
  title,
  brandStamp = true,
  hoverZoom = false,
  priority = false,
  className = '',
}: EditorialCoverImageProps) {
  const candidates: string[] = [];
  if (thumbnailUrl && thumbnailUrl.trim()) {
    candidates.push(thumbnailUrl.trim());
  }
  if (youtubeVideoId && youtubeVideoId.trim()) {
    const ytUrl = `https://i.ytimg.com/vi/${youtubeVideoId.trim()}/hqdefault.jpg`;
    if (!candidates.includes(ytUrl)) {
      candidates.push(ytUrl);
    }
  }

  const [sourceIndex, setSourceIndex] = useState(0);

  useEffect(() => {
    setSourceIndex(0);
  }, [thumbnailUrl, youtubeVideoId]);

  const currentSrc = candidates[sourceIndex] ?? null;

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#2A1E17] ${className}`}>
      {currentSrc ? (
        <img
          src={currentSrc}
          alt={`Ảnh tư liệu biên tập: ${title}`}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setSourceIndex((prev) => prev + 1)}
          className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
            hoverZoom ? 'group-hover:scale-[1.03]' : ''
          }`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#4A1715] via-[#6E2220] to-[#8C4D17] text-[#FAF7F2] p-5 text-center">
          <LotusMark className="w-9 h-9 text-[#DFB262] mb-2 opacity-90" />
          <p className="font-serif text-base sm:text-lg font-medium line-clamp-2 max-w-xs">
            {title}
          </p>
        </div>
      )}

      {/* Subtle warm editorial inset frame & balanced contrast scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#DFB262]/25 bg-gradient-to-t from-[#21150F]/80 via-[#21150F]/15 to-[#21150F]/20"
      />

      {/* Restrained Đường Về Đất Phật archival signature stamp */}
      {brandStamp && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3.5 inline-flex items-center gap-1.5 text-[10px] tracking-[0.14em] uppercase font-medium text-[#FAF7F2]/90 drop-shadow-xs"
        >
          <LotusMark className="w-3.5 h-3.5 text-[#DFB262]" />
          <span>Đường Về Đất Phật</span>
        </div>
      )}
    </div>
  );
}
