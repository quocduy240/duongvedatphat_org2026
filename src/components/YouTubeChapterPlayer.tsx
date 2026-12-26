import { useEffect, useState } from 'react';
import { Clock, ExternalLink, ListVideo, Play } from 'lucide-react';
import type { StandardizedVideoSeo, VideoChapterItem } from '../domain/videoChapters';
import { EditorialCoverImage } from './EditorialCoverImage';

interface YouTubeChapterPlayerProps {
  video: StandardizedVideoSeo;
  thumbnailUrl?: string | null;
  figureLabel?: string;
  figureCaption?: string;
  compact?: boolean;
}

/**
 * Standardized Privacy-First YouTube Player with:
 * - SEO-structured video title & metadata header
 * - Branded Đường Về Đất Phật editorial cover facade (zero tracking until click)
 * - Interactive Timeline Chapters list: clicking any chapter jumps directly to `?start=<seconds>&autoplay=1`
 */
export function YouTubeChapterPlayer({
  video,
  thumbnailUrl,
  figureLabel,
  figureCaption,
  compact = false,
}: YouTubeChapterPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [startSeconds, setStartSeconds] = useState(0);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);

  useEffect(() => {
    setIsPlaying(false);
    setStartSeconds(0);
    setActiveChapterIdx(0);
  }, [video.videoId]);

  const handleSelectChapter = (chapter: VideoChapterItem, index: number) => {
    setActiveChapterIdx(index);
    setStartSeconds(chapter.seconds);
    setIsPlaying(true);
  };

  const iframeSrc = `${video.embedBaseUrl}?autoplay=1&start=${startSeconds}&rel=0`;

  return (
    <figure className="space-y-4">
      {/* Standardized SEO Video Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[#E4D9C8]">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-wider uppercase text-[#965310] flex items-center gap-1.5">
            <ListVideo className="w-3.5 h-3.5 shrink-0" />
            <span>
              {figureLabel || 'Video Tư Liệu Chuẩn Hóa'} · {video.speaker}
            </span>
          </p>
          <h2 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-[#2A1E17] leading-snug">
            {video.seoTitle}
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#7A6A5F] shrink-0">
          <span className="inline-flex items-center gap-1 tabular-nums font-medium text-[#57473D]">
            <Clock className="w-3.5 h-3.5 text-[#965310]" />
            <span>{video.durationLabel}</span>
          </span>
          <a
            href={video.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#6E2220] hover:underline font-medium whitespace-nowrap"
          >
            <span>Mở YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* 16:9 Privacy-First Video Frame */}
      <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#C9963B]/45 bg-[#1C1410]">
        {isPlaying ? (
          <iframe
            key={`${video.videoId}-${startSeconds}`}
            src={iframeSrc}
            title={video.seoTitle}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setStartSeconds(0);
              setActiveChapterIdx(0);
              setIsPlaying(true);
            }}
            aria-label={`Phát video: ${video.seoTitle}`}
            className="group relative w-full h-full block text-left focus-visible:outline-2 focus-visible:outline-[#B86B1A]"
          >
            <EditorialCoverImage
              thumbnailUrl={thumbnailUrl}
              youtubeVideoId={video.videoId}
              title={video.seoTitle}
              priority
              hoverZoom
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
              <span className="w-16 h-16 rounded-full bg-[#6E2220]/95 text-[#FAF7F2] flex items-center justify-center border border-[#DFB262]/60 group-hover:scale-105 group-hover:bg-[#551917] transition-transform duration-200">
                <Play className="w-7 h-7 fill-current ml-1" />
              </span>
              <span className="text-xs sm:text-sm font-medium text-[#FAF7F2] bg-[#21150F]/80 px-4 py-1.5 rounded border border-[#DFB262]/30">
                Nhấn để phát video · hoặc chọn mốc thời gian bên dưới
              </span>
            </div>
          </button>
        )}
      </div>

      {/* Interactive Timeline Chapters — Quick Scan & 1-Tap Jump */}
      {video.chapters.length > 0 && (
        <div className="rounded-lg border border-[#E4D9C8] bg-[#F6F0E6]/75 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E4D9C8] bg-[#F2EBE0]/80 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#2A1E17] tracking-wide">
              Mục lục ý chính theo mốc thời gian ({video.chapters.length} phần)
            </p>
            <p className="text-[11px] text-[#7A6A5F]">
              Chạm vào từng mốc để xem nhanh đúng đoạn chia sẻ
            </p>
          </div>

          <ol className="divide-y divide-[#E4D9C8]/80">
            {video.chapters.map((chapter, idx) => {
              const isActive = isPlaying && activeChapterIdx === idx;
              return (
                <li key={`${chapter.timeLabel}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => handleSelectChapter(chapter, idx)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 sm:gap-4 transition-colors ${
                      isActive
                        ? 'bg-[#6E2220]/[0.07]'
                        : 'hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex items-center justify-center min-w-[52px] px-2 py-0.5 rounded text-xs font-semibold tabular-nums shrink-0 border ${
                        isActive
                          ? 'bg-[#6E2220] text-[#FAF7F2] border-[#6E2220]'
                          : 'bg-[#FAF7F2] text-[#6E2220] border-[#C9963B]/50'
                      }`}
                    >
                      {chapter.timeLabel}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-sm font-medium leading-snug ${
                          isActive ? 'text-[#6E2220]' : 'text-[#2A1E17]'
                        }`}
                      >
                        {chapter.title}
                      </span>
                      {!compact && chapter.summary && (
                        <span className="mt-0.5 block text-xs text-[#57473D] leading-relaxed">
                          {chapter.summary}
                        </span>
                      )}
                    </span>

                    <span
                      aria-hidden="true"
                      className={`mt-1 inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                        isActive ? 'text-[#6E2220]' : 'text-[#965310]'
                      }`}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span className="hidden sm:inline">{isActive ? 'Đang phát' : 'Xem đoạn'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Museum Archival Caption & Source Attribution */}
      <figcaption className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs text-[#7A6A5F] leading-relaxed">
        <span className="italic">
          {figureCaption || video.seoDescription}
        </span>
        <span className="shrink-0 not-italic text-[#57473D]">
          Nguồn: <strong className="font-medium text-[#2A1E17]">{video.channelName}</strong>
        </span>
      </figcaption>
    </figure>
  );
}
