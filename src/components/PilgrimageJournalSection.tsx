import { useState, useEffect, useCallback, type FormEvent, type ChangeEvent } from 'react';
import {
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ResilientImage } from './BuddhistMotifs';

export interface JournalItem {
  id: number;
  title: string;
  description: string | null;
  image_url: string | null;
  status: string;
  created_at: string;
}

interface PilgrimageJournalSectionProps {
  adminModalOpen: boolean;
  onOpenAdminModal: () => void;
  onCloseAdminModal: () => void;
}

function isSafeImageSrc(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/files/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function PilgrimageJournalSection({
  adminModalOpen,
  onOpenAdminModal,
  onCloseAdminModal,
}: PilgrimageJournalSectionProps) {
  const [items, setItems] = useState<JournalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiAvailable, setApiAvailable] = useState(true);

  // Admin token is kept strictly in React memory (cleared on logout or tab close)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Editor modal / drawer state for Create & Update
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<JournalItem | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [editorError, setEditorError] = useState('');

  // Inline delete confirmation state (no window.confirm)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const isAdmin = Boolean(adminToken);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/items', {
        headers: { Accept: 'application/json' },
      });
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('application/json')) {
        setApiAvailable(false);
        setItems([]);
        return;
      }
      const payload = (await response.json()) as { data?: JournalItem[] };
      setApiAvailable(true);
      setItems(Array.isArray(payload.data) ? payload.data : []);
    } catch {
      setApiAvailable(false);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    if (!adminModalOpen && !editorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (adminModalOpen) onCloseAdminModal();
        if (editorOpen) setEditorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adminModalOpen, editorOpen, onCloseAdminModal]);

  const showTransientFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    window.setTimeout(() => {
      setFeedbackMessage((curr) => (curr === msg ? '' : curr));
    }, 3500);
  };

  const handleVerifyAdmin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const candidate = tokenInput.trim();
    if (!candidate) {
      setAuthError('Vui lòng nhập mã quản trị (ADMIN_TOKEN).');
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${candidate}`,
          Accept: 'application/json',
        },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setAuthError(
          'API quản trị chỉ hoạt động khi chạy trên Cloudflare Workers (wrangler dev hoặc sau khi triển khai).'
        );
        return;
      }
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Mã quản trị không chính xác.');
        return;
      }

      setAdminToken(candidate);
      setTokenInput('');
      setShowToken(false);
      onCloseAdminModal();
      showTransientFeedback('Đã mở khóa chế độ Quản trị.');
    } catch {
      setAuthError('Không thể kết nối tới máy chủ xác thực.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogoutAdmin = () => {
    setAdminToken(null);
    setEditorOpen(false);
    setEditingItem(null);
    setPendingDeleteId(null);
    showTransientFeedback('Đã đăng xuất khỏi chế độ Quản trị.');
  };

  const openCreateEditor = () => {
    setEditingItem(null);
    setTitleInput('');
    setDescInput('');
    setImageUrlInput('');
    setEditorError('');
    setEditorOpen(true);
  };

  const openEditEditor = (item: JournalItem) => {
    setEditingItem(item);
    setTitleInput(item.title);
    setDescInput(item.description || '');
    setImageUrlInput(item.image_url || '');
    setEditorError('');
    setEditorOpen(true);
  };

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !adminToken) return;

    setUploadingImage(true);
    setEditorError('');
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
        body: formData,
      });

      const data = (await res.json()) as { success?: boolean; url?: string; error?: string };
      if (!res.ok || !data.success || !data.url) {
        setEditorError(data.error || 'Không thể tải ảnh lên Cloudflare R2.');
        return;
      }

      setImageUrlInput(data.url);
    } catch {
      setEditorError('Có lỗi khi tải ảnh lên máy chủ.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveItem = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!adminToken) return;

    const cleanTitle = titleInput.trim();
    if (!cleanTitle) {
      setEditorError('Vui lòng nhập tiêu đề bài viết hoặc hình ảnh.');
      return;
    }

    setSavingItem(true);
    setEditorError('');
    try {
      const endpoint = editingItem
        ? `/api/items?id=${encodeURIComponent(String(editingItem.id))}`
        : '/api/items';
      const method = editingItem ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          description: descInput.trim(),
          image_url: imageUrlInput.trim(),
        }),
      });

      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setEditorError(data.error || 'Không thể lưu nội dung.');
        return;
      }

      setEditorOpen(false);
      setEditingItem(null);
      await fetchItems();
      showTransientFeedback(
        editingItem ? 'Đã cập nhật nội dung thành công.' : 'Đã đăng bài viết mới thành công.'
      );
    } catch {
      setEditorError('Lỗi kết nối khi lưu bài viết.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (id: number) => {
    if (!adminToken) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/items?id=${encodeURIComponent(String(id))}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (res.ok) {
        setPendingDeleteId(null);
        await fetchItems();
        showTransientFeedback('Đã xóa mục nội dung.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      id="nhat-ky-doan"
      className="py-14 sm:py-20 lg:py-24 border-t border-[#E4D9C8] bg-[#FAF7F2]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
              Nhật Ký & Thông Báo Đoàn
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
              Cập nhật hình ảnh & tin tức thiện duyên
            </h2>
            <p className="mt-3 text-base text-[#57473D] leading-relaxed">
              Nơi lưu giữ thông báo mới nhất từ ban tổ chức, hình ảnh tư liệu các chuyến chiêm bái
              và dặn dò quan trọng trước ngày khởi hành.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={openCreateEditor}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Thêm bài viết</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogoutAdmin}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] text-sm font-medium text-[#57473D] hover:bg-[#F2EBE0] hover:text-[#2A1E17] transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAdminModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] bg-[#F2EBE0]/60 text-sm font-medium text-[#57473D] hover:border-[#B86B1A] hover:text-[#2A1E17] transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4 text-[#B86B1A] shrink-0" />
                <span>Quản trị (Admin)</span>
              </button>
            )}
          </div>
        </div>

        {feedbackMessage && (
          <div
            role="status"
            className="mt-6 px-4 py-3 rounded-md bg-[#F2EBE0] border border-[#C9963B]/60 text-sm text-[#2A1E17]"
          >
            {feedbackMessage}
          </div>
        )}

        {/* Content List / Empty / Loading States */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-64 rounded-lg border border-[#E4D9C8] bg-[#F2EBE0]/50 animate-pulse"
                />
              ))}
            </div>
          ) : items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {items.map((item) => {
                const safeSrc = isSafeImageSrc(item.image_url) ? item.image_url : null;
                const confirmingDelete = pendingDeleteId === item.id;
                const formattedDate = item.created_at
                  ? new Date(item.created_at).toLocaleDateString('vi-VN')
                  : '';

                return (
                  <article
                    key={item.id}
                    className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {safeSrc && (
                        <div className="aspect-[4/3] bg-[#F2EBE0] overflow-hidden border-b border-[#E4D9C8]">
                          <ResilientImage
                            src={safeSrc}
                            alt={item.title}
                            fallbackTitle={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-5 sm:p-6">
                        {formattedDate && (
                          <p className="text-xs text-[#7A6A5F] tabular-nums">{formattedDate}</p>
                        )}
                        <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#2A1E17] leading-snug">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="mt-2.5 text-sm leading-relaxed text-[#57473D] whitespace-pre-line">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="px-5 pb-5 pt-3 border-t border-[#E4D9C8]/80 flex items-center justify-between gap-2">
                        {confirmingDelete ? (
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="text-xs text-[#6E2220] font-medium">
                              Xác nhận xóa mục này?
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-[#57473D] hover:text-[#2A1E17]"
                              >
                                Hủy
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => void handleDeleteItem(item.id)}
                                className="px-3 py-1.5 min-h-[36px] rounded bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60"
                              >
                                {deletingId === item.id ? 'Đang xóa...' : 'Xóa'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditEditor(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-md text-xs font-medium text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#965310]" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(item.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-md text-xs font-medium text-[#6E2220] hover:bg-[#6E2220]/8 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-[#E4D9C8] bg-[#F2EBE0]/45 p-8 sm:p-10 text-center max-w-2xl mx-auto">
              <p className="font-serif text-2xl font-semibold text-[#2A1E17]">
                {apiAvailable
                  ? 'Chưa có bài viết hoặc thông báo nào được đăng tải'
                  : 'Sẵn sàng đồng bộ với cơ sở dữ liệu Cloudflare D1 & R2'}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#57473D]">
                {apiAvailable
                  ? 'Ban tổ chức có thể đăng nhập Quản trị (Admin) để thêm thông báo lịch bay, hình ảnh các chuyến đi trước hoặc hướng dẫn chi tiết cho đồng đạo.'
                  : 'Khi triển khai lên duongvedatphat.org (hoặc chạy wrangler dev), mọi thông báo và hình ảnh tải lên R2 sẽ tự động hiển thị tại đây.'}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openCreateEditor}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Đăng thông báo đầu tiên</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Admin Sign-In Modal */}
      {adminModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-login-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1E17]/60 backdrop-blur-[2px] p-4"
          onClick={onCloseAdminModal}
        >
          <div
            className="w-full max-w-md rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#965310]">Quản trị nội dung</p>
                <h3
                  id="admin-login-title"
                  className="mt-1 font-serif text-2xl font-semibold text-[#2A1E17]"
                >
                  Đăng nhập Quản trị (Admin)
                </h3>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại quản trị"
                onClick={onCloseAdminModal}
                className="w-10 h-10 rounded-md flex items-center justify-center text-[#57473D] hover:bg-[#F2EBE0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-2.5 text-sm text-[#57473D] leading-relaxed">
              Nhập mã quản trị để mở khóa quyền Thêm, Sửa, Xóa bài viết và tải hình ảnh trực tiếp
              lên kho lưu trữ R2.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleVerifyAdmin} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-token-input"
                  className="block text-sm font-medium text-[#2A1E17]"
                >
                  Mã quản trị (ADMIN_TOKEN)
                </label>
                <div className="mt-1.5 relative">
                  <input
                    id="admin-token-input"
                    type={showToken ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="Nhập mã bảo mật quản trị..."
                    className="w-full min-h-[46px] pl-3.5 pr-11 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                  />
                  <button
                    type="button"
                    aria-label={showToken ? 'Ẩn mã quản trị' : 'Hiện mã quản trị'}
                    onClick={() => setShowToken((prev) => !prev)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#7A6A5F] hover:text-[#2A1E17]"
                  >
                    {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onCloseAdminModal}
                  className="px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] text-sm font-medium text-[#57473D] hover:bg-[#F2EBE0]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60 whitespace-nowrap"
                >
                  {authLoading ? 'Đang xác thực...' : 'Xác nhận'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Create / Edit Item Modal */}
      {editorOpen && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-editor-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2A1E17]/60 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-xl sm:rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#965310]">
                  {editingItem ? 'Cập nhật bài viết' : 'Tạo bài viết mới'}
                </p>
                <h3
                  id="item-editor-title"
                  className="mt-1 font-serif text-2xl font-semibold text-[#2A1E17]"
                >
                  {editingItem ? 'Chỉnh sửa thông báo đoàn' : 'Thêm thông báo & hình ảnh'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Đóng trình soạn thảo"
                onClick={() => setEditorOpen(false)}
                className="w-10 h-10 rounded-md flex items-center justify-center text-[#57473D] hover:bg-[#F2EBE0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editorError && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]"
              >
                {editorError}
              </div>
            )}

            <form onSubmit={handleSaveItem} className="mt-5 space-y-4">
              <div>
                <label htmlFor="item-title" className="block text-sm font-medium text-[#2A1E17]">
                  Tiêu đề <span className="text-[#6E2220]">*</span>
                </label>
                <input
                  id="item-title"
                  type="text"
                  required
                  maxLength={200}
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Ví dụ: Hướng dẫn chuẩn bị áo tràng và giờ tập trung Tân Sơn Nhất"
                  className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                />
              </div>

              <div>
                <label htmlFor="item-desc" className="block text-sm font-medium text-[#2A1E17]">
                  Nội dung chi tiết
                </label>
                <textarea
                  id="item-desc"
                  rows={4}
                  maxLength={4000}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="Nhập nội dung thông báo hoặc ghi chú hành hương..."
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-[#2A1E17]">
                  Hình ảnh minh họa (tải lên R2 hoặc nhập liên kết HTTPS)
                </span>
                <div className="mt-1.5 flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="item-image-url"
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="/api/files/uploads/... hoặc https://..."
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
                  />
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#6E2220] text-sm font-medium text-[#6E2220] hover:bg-[#6E2220]/5 cursor-pointer whitespace-nowrap">
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>{uploadingImage ? 'Đang tải...' : 'Tải ảnh R2'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploadingImage}
                      onChange={handleUploadImage}
                      className="sr-only"
                    />
                  </label>
                </div>

                {isSafeImageSrc(imageUrlInput) && (
                  <div className="mt-3 rounded-md overflow-hidden border border-[#E4D9C8] aspect-[16/9] bg-[#F2EBE0]">
                    <ResilientImage
                      src={imageUrlInput}
                      alt="Xem trước hình ảnh tải lên"
                      fallbackTitle="Xem trước hình ảnh"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E4D9C8]">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] text-sm font-medium text-[#57473D] hover:bg-[#F2EBE0]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingItem || uploadingImage}
                  className="px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60 whitespace-nowrap"
                >
                  {savingItem ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Đăng bài viết'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
