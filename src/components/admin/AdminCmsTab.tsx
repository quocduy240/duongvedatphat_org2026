import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { Loader2, Pin, Plus, Save, Trash2 } from 'lucide-react';
import type {
  AnnouncementEntity,
  ArticleCategory,
  ArticleEntity,
  FaqEntity,
} from '../../domain/entities';
import {
  createAdminAnnouncement,
  createAdminArticle,
  createAdminFaq,
  deleteAdminAnnouncement,
  deleteAdminArticle,
  deleteAdminFaq,
  listAdminAnnouncements,
  listAdminArticles,
  listAdminFaqs,
  updateAdminAnnouncement,
  updateAdminArticle,
  updateAdminFaq,
  updateTourConfig,
} from '../../lib/adminApi';
import { fetchPublicTourBundle, getArticleCategoryLabel } from '../../lib/publicApi';
import {
  extractYouTubeVideoId,
  formatChaptersToLines,
  parseChapterLines,
  resolveArticleVideoSeo,
  stripVideoTimelineBlock,
  upsertVideoTimelineBlock,
} from '../../domain/videoChapters';
import { AdminVideoTimelineFields } from './AdminVideoTimelineFields';

type CmsSubTab = 'tour' | 'articles' | 'faqs' | 'announcements';

interface AdminCmsTabProps {
  onDataMutated: () => void;
}

export function AdminCmsTab({ onDataMutated }: AdminCmsTabProps) {
  const [subTab, setSubTab] = useState<CmsSubTab>('tour');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Tour config
  const [maxSeats, setMaxSeats] = useState(30);
  const [inclusionsText, setInclusionsText] = useState('');
  const [exclusionsText, setExclusionsText] = useState('');
  const [depositPolicy, setDepositPolicy] = useState('');

  // Articles
  const [articles, setArticles] = useState<ArticleEntity[]>([]);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [artSlug, setArtSlug] = useState('');
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState<ArticleCategory>('cam_nang');
  const [artVideoId, setArtVideoId] = useState('');
  const [artVideoSeoTitle, setArtVideoSeoTitle] = useState('');
  const [artVideoDuration, setArtVideoDuration] = useState('');
  const [artVideoTimeline, setArtVideoTimeline] = useState('');
  const [artDays, setArtDays] = useState('');
  const [artSite, setArtSite] = useState('');
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artBody, setArtBody] = useState('');
  const [artStatus, setArtStatus] = useState('published');

  // FAQs
  const [faqs, setFaqs] = useState<FaqEntity[]>([]);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [faqOrder, setFaqOrder] = useState(1);

  // Announcements
  const [announcements, setAnnouncements] = useState<AnnouncementEntity[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annSeverity, setAnnSeverity] = useState<'info' | 'warning' | 'urgent'>('info');
  const [annPinned, setAnnPinned] = useState(true);

  const loadAllCms = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [{ bundle }, artList, faqList, annList] = await Promise.all([
        fetchPublicTourBundle(),
        listAdminArticles(),
        listAdminFaqs(),
        listAdminAnnouncements(),
      ]);
      setMaxSeats(bundle.tour.max_seats);
      setInclusionsText(bundle.tour.inclusions.join('\n'));
      setExclusionsText(bundle.tour.exclusions.join('\n'));
      setDepositPolicy(bundle.tour.deposit_policy_markdown);
      setArticles(artList);
      setFaqs(faqList);
      setAnnouncements(annList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu CMS.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllCms();
  }, [loadAllCms]);

  const handleSaveTour = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      await updateTourConfig({
        max_seats: Math.max(1, Number(maxSeats) || 30),
        inclusions: inclusionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        exclusions: exclusionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        deposit_policy_markdown: depositPolicy.trim(),
      });
      setNotice('Đã lưu cấu hình số chỗ, hạng mục bao gồm/chưa bao gồm và chính sách cọc.');
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu cấu hình tour.');
    } finally {
      setSaving(false);
    }
  };

  const resetArticleForm = () => {
    setEditingArticleId(null);
    setArtSlug('');
    setArtTitle('');
    setArtCategory('cam_nang');
    setArtVideoId('');
    setArtVideoSeoTitle('');
    setArtVideoDuration('');
    setArtVideoTimeline('');
    setArtDays('');
    setArtSite('');
    setArtExcerpt('');
    setArtBody('');
    setArtStatus('published');
  };

  const startEditArticle = (art: ArticleEntity) => {
    setEditingArticleId(art.id);
    setArtSlug(art.slug);
    setArtTitle(art.title);
    setArtCategory(art.category);
    setArtVideoId(art.youtube_video_id ?? '');
    const resolvedVideo = resolveArticleVideoSeo(art);
    setArtVideoSeoTitle(resolvedVideo?.seoTitle ?? '');
    setArtVideoDuration(resolvedVideo?.durationLabel ?? '');
    setArtVideoTimeline(resolvedVideo ? formatChaptersToLines(resolvedVideo.chapters) : '');
    setArtDays(art.linked_day_numbers.join(','));
    setArtSite(art.linked_holy_site_code ?? '');
    setArtExcerpt(art.excerpt);
    setArtBody(stripVideoTimelineBlock(art.content_markdown));
    setArtStatus(art.status);
  };

  const handleSaveArticle = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    const parsedDays = artDays
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 12);
    const cleanVideoId = extractYouTubeVideoId(artVideoId);
    const chapters = parseChapterLines(artVideoTimeline);
    const finalMarkdown = cleanVideoId
      ? upsertVideoTimelineBlock(artBody.trim(), {
          seoTitle: artVideoSeoTitle.trim(),
          durationLabel: artVideoDuration.trim(),
          chapters,
        })
      : stripVideoTimelineBlock(artBody.trim());

    try {
      if (editingArticleId) {
        await updateAdminArticle(editingArticleId, {
          slug: artSlug.trim(),
          title: artTitle.trim(),
          category: artCategory,
          youtube_video_id: cleanVideoId,
          source_url: cleanVideoId ? `https://www.youtube.com/watch?v=${cleanVideoId}` : null,
          linked_day_numbers: parsedDays,
          linked_holy_site_code: artSite || null,
          excerpt: artExcerpt.trim(),
          content_markdown: finalMarkdown,
          status: artStatus,
        });
        setNotice('Đã cập nhật bài viết Cẩm nang & chuẩn hóa mốc timeline video.');
      } else {
        await createAdminArticle({
          slug: artSlug.trim(),
          title: artTitle.trim(),
          category: artCategory,
          youtube_video_id: cleanVideoId,
          source_channel: 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
          source_url: cleanVideoId ? `https://www.youtube.com/watch?v=${cleanVideoId}` : null,
          linked_day_numbers: parsedDays,
          linked_holy_site_code: artSite || null,
          excerpt: artExcerpt.trim(),
          content_markdown: finalMarkdown,
          status: artStatus,
        });
        setNotice('Đã thêm bài viết Cẩm nang mới kèm cấu hình Video SEO & Timeline.');
      }
      resetArticleForm();
      await loadAllCms();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài viết.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    setError('');
    try {
      await deleteAdminArticle(id);
      if (editingArticleId === id) resetArticleForm();
      setNotice('Đã xóa bài viết Cẩm nang.');
      await loadAllCms();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa bài viết.');
    }
  };

  const handleSaveFaq = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      if (editingFaqId) {
        await updateAdminFaq(editingFaqId, {
          question: faqQuestion.trim(),
          answer: faqAnswer.trim(),
          sort_order: Number(faqOrder) || 1,
        });
        setNotice('Đã cập nhật câu hỏi thường gặp.');
      } else {
        await createAdminFaq({
          question: faqQuestion.trim(),
          answer: faqAnswer.trim(),
          sort_order: Number(faqOrder) || faqs.length + 1,
          is_published: true,
        });
        setNotice('Đã thêm câu hỏi thường gặp mới.');
      }
      setEditingFaqId(null);
      setFaqQuestion('');
      setFaqAnswer('');
      setFaqOrder(faqs.length + 2);
      await loadAllCms();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu câu hỏi FAQ.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      await deleteAdminFaq(id);
      setNotice('Đã xóa câu hỏi FAQ.');
      await loadAllCms();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa FAQ.');
    }
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      await createAdminAnnouncement({
        title: annTitle.trim(),
        body: annBody.trim(),
        severity: annSeverity,
        is_pinned: annPinned,
        is_published: true,
      });
      setAnnTitle('');
      setAnnBody('');
      setNotice('Đã đăng thông báo đoàn mới.');
      await loadAllCms();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng thông báo.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (ann: AnnouncementEntity) => {
    try {
      await updateAdminAnnouncement(ann.id, { is_pinned: !ann.is_pinned });
      await loadAllCms();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đổi trạng thái ghim.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await deleteAdminAnnouncement(id);
      setNotice('Đã xóa thông báo.');
      await loadAllCms();
      onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa thông báo.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-[#E4D9C8] p-10 text-center text-sm text-[#7A6A5F] flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#6E2220]" />
        <span>Đang tải dữ liệu nội dung...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Sub-tab Switcher */}
      <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-[#F2EBE0] border border-[#E4D9C8]">
        {[
          { id: 'tour' as const, label: 'Cấu hình Tour & Chính sách' },
          { id: 'articles' as const, label: `Cẩm nang & Video (${articles.length})` },
          { id: 'faqs' as const, label: `Hỏi đáp FAQ (${faqs.length})` },
          { id: 'announcements' as const, label: `Thông báo đoàn (${announcements.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setSubTab(t.id);
              setNotice('');
              setError('');
            }}
            className={`px-3.5 py-2 min-h-[38px] rounded-md text-xs font-medium transition-colors ${
              subTab === t.id
                ? 'bg-white text-[#6E2220] shadow-xs'
                : 'text-[#57473D] hover:text-[#2A1E17]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="p-3 rounded-md bg-[#DCFCE7] border border-[#BBF7D0] text-xs font-medium text-[#166534]">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-md bg-[#FEE2E2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Sub-tab 1: Tour Config */}
      {subTab === 'tour' && (
        <form onSubmit={handleSaveTour} className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-4">
          <div className="max-w-xs">
            <label className="block text-xs font-semibold text-[#2A1E17]">
              Số lượng ghế tối đa của đoàn
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={maxSeats}
              onChange={(e) => setMaxSeats(Number(e.target.value))}
              className="mt-1 w-full min-h-[40px] px-3 rounded-md border border-[#D8CBB8] text-sm tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2A1E17]">
                Hạng mục Đã bao gồm (mỗi dòng 1 mục)
              </label>
              <textarea
                rows={7}
                value={inclusionsText}
                onChange={(e) => setInclusionsText(e.target.value)}
                className="mt-1 w-full p-3 rounded-md border border-[#D8CBB8] text-xs leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2A1E17]">
                Hạng mục Chưa bao gồm (mỗi dòng 1 mục)
              </label>
              <textarea
                rows={7}
                value={exclusionsText}
                onChange={(e) => setExclusionsText(e.target.value)}
                className="mt-1 w-full p-3 rounded-md border border-[#D8CBB8] text-xs leading-relaxed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2A1E17]">
              Chính sách đặt cọc, hoàn hủy &amp; đổi vé
            </label>
            <textarea
              rows={4}
              value={depositPolicy}
              onChange={(e) => setDepositPolicy(e.target.value)}
              className="mt-1 w-full p-3 rounded-md border border-[#D8CBB8] text-sm leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình Tour'}</span>
          </button>
        </form>
      )}

      {/* Sub-tab 2: Articles */}
      {subTab === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveArticle}
            className="lg:col-span-6 bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm text-[#2A1E17]">
                {editingArticleId ? 'Chỉnh sửa bài viết Cẩm nang' : 'Thêm bài viết / video mới'}
              </h4>
              {editingArticleId && (
                <button
                  type="button"
                  onClick={resetArticleForm}
                  className="text-xs text-[#6E2220] hover:underline"
                >
                  Hủy sửa
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#57473D]">Tiêu đề *</label>
                <input
                  type="text"
                  required
                  value={artTitle}
                  onChange={(e) => setArtTitle(e.target.value)}
                  className="mt-1 w-full min-h-[38px] px-3 rounded border border-[#D8CBB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D]">Đường dẫn (slug) *</label>
                <input
                  type="text"
                  required
                  value={artSlug}
                  onChange={(e) => setArtSlug(e.target.value)}
                  placeholder="ky-tich-lam-ty-ni"
                  className="mt-1 w-full min-h-[38px] px-3 rounded border border-[#D8CBB8] text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D]">Chuyên mục</label>
                <select
                  value={artCategory}
                  onChange={(e) => setArtCategory(e.target.value as ArticleCategory)}
                  className="mt-1 w-full min-h-[38px] px-2.5 rounded border border-[#D8CBB8] text-xs bg-white"
                >
                  <option value="cam_nang">Cẩm nang</option>
                  <option value="lich_su">Lịch sử Thánh tích</option>
                  <option value="tu_tap">Mật pháp &amp; Tu tập</option>
                </select>
              </div>
              <AdminVideoTimelineFields
                videoInput={artVideoId}
                onChangeVideoInput={setArtVideoId}
                seoTitle={artVideoSeoTitle}
                onChangeSeoTitle={setArtVideoSeoTitle}
                durationLabel={artVideoDuration}
                onChangeDurationLabel={setArtVideoDuration}
                timelineText={artVideoTimeline}
                onChangeTimelineText={setArtVideoTimeline}
                articleTitleFallback={artTitle}
              />
              <div>
                <label className="block text-xs font-medium text-[#57473D]">Ngày liên kết (VD: 1,3,7)</label>
                <input
                  type="text"
                  value={artDays}
                  onChange={(e) => setArtDays(e.target.value)}
                  placeholder="2,11"
                  className="mt-1 w-full min-h-[38px] px-3 rounded border border-[#D8CBB8] text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D]">Thánh tích liên kết</label>
                <select
                  value={artSite}
                  onChange={(e) => setArtSite(e.target.value)}
                  className="mt-1 w-full min-h-[38px] px-2.5 rounded border border-[#D8CBB8] text-xs bg-white"
                >
                  <option value="">Không gắn cụ thể</option>
                  <option value="bodh-gaya">Bồ Đề Đạo Tràng</option>
                  <option value="sarnath">Vườn Lộc Uyển</option>
                  <option value="kushinagar">Câu Thi Na</option>
                  <option value="lumbini">Lâm Tỳ Ni</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D]">Trạng thái</label>
                <select
                  value={artStatus}
                  onChange={(e) => setArtStatus(e.target.value)}
                  className="mt-1 w-full min-h-[38px] px-2.5 rounded border border-[#D8CBB8] text-xs bg-white"
                >
                  <option value="published">Công khai</option>
                  <option value="draft">Bản nháp</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#57473D]">Mô tả ngắn</label>
                <textarea
                  rows={2}
                  value={artExcerpt}
                  onChange={(e) => setArtExcerpt(e.target.value)}
                  className="mt-1 w-full p-2.5 rounded border border-[#D8CBB8] text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#57473D]">Nội dung bài viết (Markdown)</label>
                <textarea
                  rows={5}
                  value={artBody}
                  onChange={(e) => setArtBody(e.target.value)}
                  className="mt-1 w-full p-2.5 rounded border border-[#D8CBB8] text-xs leading-relaxed"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editingArticleId ? 'Cập nhật bài viết' : 'Đăng bài viết mới'}</span>
            </button>
          </form>

          <div className="lg:col-span-6 bg-white rounded-lg border border-[#E4D9C8] divide-y divide-[#E4D9C8]">
            {articles.map((art) => (
              <div key={art.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#965310]">
                    {getArticleCategoryLabel(art.category)} · {art.status === 'published' ? 'Công khai' : 'Nháp'}
                    {art.youtube_video_id ? ` · YT: ${art.youtube_video_id}` : ''}
                  </p>
                  <p className="font-medium text-sm text-[#2A1E17] mt-0.5">{art.title}</p>
                  <p className="text-xs text-[#7A6A5F] mt-0.5 truncate">/cam-nang/{art.slug}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditArticle(art)}
                    className="px-2.5 py-1 rounded border border-[#E4D9C8] text-xs font-medium text-[#2A1E17] hover:bg-[#FAF7F2]"
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa bài ${art.title}`}
                    onClick={() => void handleDeleteArticle(art.id)}
                    className="p-1.5 rounded border border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2]/50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 3: FAQs */}
      {subTab === 'faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveFaq}
            className="lg:col-span-5 bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-3"
          >
            <h4 className="font-semibold text-sm text-[#2A1E17]">
              {editingFaqId ? 'Chỉnh sửa câu hỏi FAQ' : 'Thêm câu hỏi thường gặp'}
            </h4>
            <div>
              <label className="block text-xs font-medium text-[#57473D]">Câu hỏi *</label>
              <input
                type="text"
                required
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
                className="mt-1 w-full min-h-[38px] px-3 rounded border border-[#D8CBB8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D]">Câu trả lời *</label>
              <textarea
                rows={4}
                required
                value={faqAnswer}
                onChange={(e) => setFaqAnswer(e.target.value)}
                className="mt-1 w-full p-2.5 rounded border border-[#D8CBB8] text-xs leading-relaxed"
              />
            </div>
            <div className="max-w-[120px]">
              <label className="block text-xs font-medium text-[#57473D]">Thứ tự</label>
              <input
                type="number"
                value={faqOrder}
                onChange={(e) => setFaqOrder(Number(e.target.value))}
                className="mt-1 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] text-xs tabular-nums"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingFaqId ? 'Cập nhật FAQ' : 'Thêm FAQ'}</span>
              </button>
              {editingFaqId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFaqId(null);
                    setFaqQuestion('');
                    setFaqAnswer('');
                  }}
                  className="text-xs text-[#57473D] hover:underline"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-lg border border-[#E4D9C8] divide-y divide-[#E4D9C8]">
            {faqs.map((faq) => (
              <div key={faq.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-sm text-[#2A1E17]">
                    {faq.sort_order}. {faq.question}
                  </p>
                  <p className="text-xs text-[#57473D] mt-1 leading-relaxed">{faq.answer}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFaqId(faq.id);
                      setFaqQuestion(faq.question);
                      setFaqAnswer(faq.answer);
                      setFaqOrder(faq.sort_order);
                    }}
                    className="px-2.5 py-1 rounded border border-[#E4D9C8] text-xs font-medium hover:bg-[#FAF7F2]"
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    aria-label="Xóa FAQ"
                    onClick={() => void handleDeleteFaq(faq.id)}
                    className="p-1.5 rounded border border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2]/50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Announcements */}
      {subTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleCreateAnnouncement}
            className="lg:col-span-5 bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-3"
          >
            <h4 className="font-semibold text-sm text-[#2A1E17]">Đăng thông báo đoàn mới</h4>
            <div>
              <label className="block text-xs font-medium text-[#57473D]">Tiêu đề thông báo *</label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="mt-1 w-full min-h-[38px] px-3 rounded border border-[#D8CBB8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D]">Nội dung *</label>
              <textarea
                rows={4}
                required
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                className="mt-1 w-full p-2.5 rounded border border-[#D8CBB8] text-xs leading-relaxed"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <select
                value={annSeverity}
                onChange={(e) =>
                  setAnnSeverity(e.target.value as 'info' | 'warning' | 'urgent')
                }
                className="min-h-[36px] px-2.5 rounded border border-[#D8CBB8] text-xs bg-white"
              >
                <option value="info">Thông tin thường</option>
                <option value="warning">Lưu ý quan trọng</option>
                <option value="urgent">Khẩn cấp</option>
              </select>
              <label className="inline-flex items-center gap-2 text-xs text-[#2A1E17]">
                <input
                  type="checkbox"
                  checked={annPinned}
                  onChange={(e) => setAnnPinned(e.target.checked)}
                />
                <span>Ghim lên đầu trang chủ</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Đăng thông báo</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-lg border border-[#E4D9C8] divide-y divide-[#E4D9C8]">
            {announcements.map((ann) => (
              <div key={ann.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#965310]">
                    {ann.is_pinned ? 'Đang ghim trang chủ · ' : ''}
                    Mức độ: {ann.severity}
                  </p>
                  <p className="font-medium text-sm text-[#2A1E17] mt-0.5">{ann.title}</p>
                  <p className="text-xs text-[#57473D] mt-1 leading-relaxed">{ann.body}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleTogglePin(ann)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-medium ${
                      ann.is_pinned
                        ? 'border-[#C9963B] bg-[#F2EBE0] text-[#6E2220]'
                        : 'border-[#E4D9C8] text-[#57473D] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <Pin className="w-3 h-3" />
                    <span>{ann.is_pinned ? 'Bỏ ghim' : 'Ghim'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Xóa thông báo"
                    onClick={() => void handleDeleteAnnouncement(ann.id)}
                    className="p-1.5 rounded border border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2]/50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
