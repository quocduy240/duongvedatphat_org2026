import { ListVideo, Sparkles } from 'lucide-react';
import {
  extractYouTubeVideoId,
  parseChapterLines,
  SAMPLE_VIDEO_TIMELINE_TEMPLATE,
} from '../../domain/videoChapters';

interface AdminVideoTimelineFieldsProps {
  videoInput: string;
  onChangeVideoInput: (value: string) => void;
  seoTitle: string;
  onChangeSeoTitle: (value: string) => void;
  durationLabel: string;
  onChangeDurationLabel: (value: string) => void;
  timelineText: string;
  onChangeTimelineText: (value: string) => void;
  articleTitleFallback: string;
}

/**
 * Standardized Admin editor block for embedding any YouTube video with:
 * - Auto YouTube ID extraction (accepts full URL or 11-char ID)
 * - SEO Video Title & Duration
 * - Interactive Timeline Chapters (`MM:SS | Tiêu đề ý chính | Tóm tắt ngắn`)
 * Automatically powers both YouTubeChapterPlayer and Google VideoObject + Clip JSON-LD.
 */
export function AdminVideoTimelineFields({
  videoInput,
  onChangeVideoInput,
  seoTitle,
  onChangeSeoTitle,
  durationLabel,
  onChangeDurationLabel,
  timelineText,
  onChangeTimelineText,
  articleTitleFallback,
}: AdminVideoTimelineFieldsProps) {
  const extractedId = extractYouTubeVideoId(videoInput);
  const parsedChapters = parseChapterLines(timelineText);

  const handleInsertTemplate = () => {
    if (!seoTitle.trim() && articleTitleFallback.trim()) {
      onChangeSeoTitle(`${articleTitleFallback.trim()} — Hòa thượng Thích Huyền Diệu`);
    }
    if (!durationLabel.trim()) {
      onChangeDurationLabel('15:00');
    }
    if (!timelineText.trim()) {
      onChangeTimelineText(SAMPLE_VIDEO_TIMELINE_TEMPLATE);
    }
  };

  return (
    <div className="sm:col-span-2 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#6E2220] flex items-center gap-1.5">
          <ListVideo className="w-3.5 h-3.5" />
          <span>Chuẩn hóa Video YouTube (SEO &amp; Mốc Timeline)</span>
        </p>
        <button
          type="button"
          onClick={handleInsertTemplate}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#C9963B]/70 bg-white text-[11px] font-medium text-[#6E2220] hover:bg-[#F2EBE0] transition-colors"
        >
          <Sparkles className="w-3 h-3" />
          <span>Chèn mẫu chuẩn SEO</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-[#57473D]">
            Link YouTube hoặc Video ID
          </label>
          <input
            type="text"
            value={videoInput}
            onChange={(e) => onChangeVideoInput(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... hoặc WpRdYwlOWNI"
            className="mt-1 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs font-mono"
          />
          {extractedId && videoInput.trim() !== extractedId && (
            <p className="mt-1 text-[11px] text-[#2F6A4A]">
              Đã trích xuất Video ID: <span className="font-mono font-semibold">{extractedId}</span>
            </p>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#57473D]">Thời lượng (MM:SS)</label>
          <input
            type="text"
            value={durationLabel}
            onChange={(e) => onChangeDurationLabel(e.target.value)}
            placeholder="18:30"
            className="mt-1 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs tabular-nums"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-[#57473D]">
          Tiêu đề Video chuẩn SEO (tối ưu Google Video &amp; GEO)
        </label>
        <input
          type="text"
          value={seoTitle}
          onChange={(e) => onChangeSeoTitle(e.target.value)}
          placeholder="Mật Pháp Lạy Kinh Pháp Hoa — Hòa thượng Thích Huyền Diệu"
          className="mt-1 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs"
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label className="block text-[11px] font-medium text-[#57473D]">
            Mục lục ý chính theo mốc thời gian (mỗi dòng: MM:SS | Tiêu đề | Tóm tắt)
          </label>
          <span className="text-[11px] text-[#7A6A5F] tabular-nums">
            {parsedChapters.length} mốc hợp lệ
          </span>
        </div>
        <textarea
          rows={4}
          value={timelineText}
          onChange={(e) => onChangeTimelineText(e.target.value)}
          placeholder={SAMPLE_VIDEO_TIMELINE_TEMPLATE}
          className="mt-1 w-full p-2.5 rounded border border-[#D8CBB8] bg-white text-xs font-mono leading-relaxed"
        />
      </div>
    </div>
  );
}
