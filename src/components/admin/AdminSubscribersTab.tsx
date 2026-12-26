import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Download,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import type { SubscriberListOverview, SubscriberStatus } from '../../domain/entities';
import {
  broadcastItineraryEmail,
  deleteAdminSubscriber,
  downloadSubscribersCsv,
  listAdminSubscribers,
  updateAdminSubscriberStatus,
} from '../../lib/adminApi';
import { formatIsoDateVi } from '../../lib/publicApi';

const SOURCE_LABELS: Record<string, string> = {
  itinerary_section: 'Mục Lịch trình',
  homepage: 'Trang chủ',
  footer: 'Chân trang',
};

export function AdminSubscribersTab() {
  const [overview, setOverview] = useState<SubscriberListOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SubscriberStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  // Broadcast itinerary update panel
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [subject, setSubject] = useState('[Đường Về Đất Phật] Cập nhật lịch trình hành hương mới nhất');
  const [headline, setHeadline] = useState('Thông báo lịch trình & đợt khởi hành mới');
  const [highlightDates, setHighlightDates] = useState('02/03 – 14/03/2027 (DL) · 25/01 – 07/02 Đinh Mùi (ÂL)');
  const [messageBody, setMessageBody] = useState(
    'Kính thưa quý đồng đạo,\n\nBan tổ chức Đường Về Đất Phật trân trọng gửi tới quý vị thông tin cập nhật mới nhất về lịch trình 12 ngày chiêm bái Tứ Động Tâm Ấn Độ – Nepal.\n\nQuý đồng đạo vui lòng nhấn vào nút bên dưới để xem chi tiết từng ngày và tải bản PDF mới nhất.'
  );
  const [ctaLabel, setCtaLabel] = useState('Xem lịch trình chi tiết');
  const [ctaUrl, setCtaUrl] = useState('/#lich-trinh');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [confirmLiveBroadcast, setConfirmLiveBroadcast] = useState(false);

  const loadSubscribers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminSubscribers({
        q: query.trim() || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
      });
      setOverview(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải danh sách email đăng ký nhận lịch trình.'
      );
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  useEffect(() => {
    void loadSubscribers();
  }, [loadSubscribers]);

  const handleToggleStatus = async (id: string, current: SubscriberStatus) => {
    const next: SubscriberStatus = current === 'active' ? 'unsubscribed' : 'active';
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await updateAdminSubscriberStatus(id, next);
      setNotice(
        next === 'active'
          ? 'Đã kích hoạt lại trạng thái nhận email.'
          : 'Đã chuyển sang trạng thái hủy nhận tin.'
      );
      await loadSubscribers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái email.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await deleteAdminSubscriber(id);
      setConfirmDeleteId(null);
      setNotice('Đã xóa email khỏi danh sách đăng ký.');
      await loadSubscribers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa email này.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = async (onlyActive: boolean) => {
    setExportingCsv(true);
    setError('');
    try {
      await downloadSubscribersCsv(onlyActive);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xuất file CSV.');
    } finally {
      setExportingCsv(false);
    }
  };

  const executeBroadcast = async (testOnly: boolean) => {
    setSendingBroadcast(true);
    setError('');
    setNotice('');
    try {
      const res = await broadcastItineraryEmail({
        subject,
        headline,
        highlight_dates: highlightDates,
        message_body: messageBody,
        cta_label: ctaLabel,
        cta_url: ctaUrl,
        test_only: testOnly,
      });
      setConfirmLiveBroadcast(false);
      if (res.test_only) {
        setNotice('Đã gửi email thử nghiệm tới hộp thư quản trị của bạn.');
      } else {
        setNotice(
          `Đã gửi thông báo lịch trình tới ${res.sent_count}/${res.total_recipients} email đang đăng ký${
            res.failed_count > 0 ? ` (${res.failed_count} email chưa gửi được)` : ''
          }.`
        );
        await loadSubscribers();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi email thông báo lịch trình.');
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void loadSubscribers();
  };

  const subscribers = overview?.subscribers ?? [];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
            Email nhận lịch trình mới nhất
          </h1>
          <p className="text-xs sm:text-sm text-[#57473D] mt-0.5">
            Quản lý danh sách đồng đạo đăng ký nhận lịch trình qua email, xuất CSV hoặc gửi thông báo
            khi mở đợt mới.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadSubscribers()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#57473D] hover:bg-[#F2EBE0] whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            disabled={exportingCsv}
            onClick={() => void handleExportCsv(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#2A1E17] hover:bg-[#F2EBE0] disabled:opacity-60 whitespace-nowrap"
          >
            {exportingCsv ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#6E2220]" />
            )}
            <span>Xuất CSV (Đang nhận tin)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowBroadcast((prev) => !prev);
              setConfirmLiveBroadcast(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{showBroadcast ? 'Đóng khung gửi tin' : 'Gửi thông báo lịch trình'}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
          <p className="text-xs font-medium text-[#7A6A5F] flex items-center justify-between">
            <span>Tổng email đăng ký</span>
            <Mail className="w-4 h-4 text-[#965310]" />
          </p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#2A1E17] tabular-nums">
            {overview?.total ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
          <p className="text-xs font-medium text-[#7A6A5F]">Đang nhận lịch trình</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#166534] tabular-nums">
            {overview?.active_count ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
          <p className="text-xs font-medium text-[#7A6A5F]">Đã hủy đăng ký</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#7A6A5F] tabular-nums">
            {overview?.unsubscribed_count ?? 0}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-xs sm:text-sm text-[#6E2220]"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-md bg-[#166534]/8 border border-[#166534]/25 text-xs sm:text-sm text-[#166534] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Broadcast Composer */}
      {showBroadcast && (
        <div className="bg-white rounded-lg border border-[#E4D9C8] p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#2A1E17]">
              Soạn thông báo lịch trình mới gửi qua email
            </h2>
            <p className="text-xs text-[#57473D] mt-0.5">
              Mỗi email gửi đi đều tự động kèm liên kết hủy đăng ký riêng. Nên gửi thử về email quản
              trị trước khi gửi hàng loạt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2A1E17]">
                Tiêu đề email (Subject)
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#2A1E17]">
                Tiêu đề chính trong thư
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#2A1E17]">
                Thời gian khởi hành nổi bật (không bắt buộc)
              </label>
              <input
                type="text"
                value={highlightDates}
                onChange={(e) => setHighlightDates(e.target.value)}
                placeholder="Ví dụ: 02/03 – 14/03/2027 (DL)"
                className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#2A1E17]">Nhãn nút bấm</label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2A1E17]">Đường dẫn nút</label>
                <input
                  type="text"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="/#lich-trinh"
                  className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#2A1E17]">
                Nội dung thông báo
              </label>
              <textarea
                rows={5}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4D9C8]">
            <button
              type="button"
              disabled={sendingBroadcast}
              onClick={() => void executeBroadcast(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-xs font-medium text-[#2A1E17] hover:bg-[#F2EBE0] disabled:opacity-60 whitespace-nowrap"
            >
              {sendingBroadcast && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Gửi thử về email quản trị</span>
            </button>

            {confirmLiveBroadcast ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#6E2220] tabular-nums">
                  Xác nhận gửi tới {overview?.active_count ?? 0} email đang hoạt động?
                </span>
                <button
                  type="button"
                  disabled={sendingBroadcast}
                  onClick={() => void executeBroadcast(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60 whitespace-nowrap"
                >
                  {sendingBroadcast && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Xác nhận gửi ngay</span>
                </button>
                <button
                  type="button"
                  disabled={sendingBroadcast}
                  onClick={() => setConfirmLiveBroadcast(false)}
                  className="px-3 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] text-xs text-[#57473D]"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={sendingBroadcast || (overview?.active_count ?? 0) === 0}
                onClick={() => setConfirmLiveBroadcast(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi tới {overview?.active_count ?? 0} email đang đăng ký</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EBE0] border border-[#E4D9C8] self-start">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'active', label: 'Đang nhận tin' },
              { id: 'unsubscribed', label: 'Đã hủy' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-[#6E2220] shadow-xs'
                  : 'text-[#57473D] hover:text-[#2A1E17]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#7A6A5F] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo email hoặc họ tên..."
              className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-md bg-white border border-[#E4D9C8] text-sm text-[#2A1E17]"
            />
          </div>
        </form>
      </div>

      {/* Subscribers Table */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#7A6A5F] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#6E2220]" />
            <span>Đang tải danh sách email...</span>
          </div>
        ) : subscribers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#7A6A5F]">
            Chưa có email đăng ký nào khớp điều kiện lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4D9C8] bg-[#FAF7F2] text-xs font-semibold text-[#7A6A5F]">
                  <th className="py-3 px-4">Email &amp; Họ tên</th>
                  <th className="py-3 px-4">Nguồn</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ngày đăng ký</th>
                  <th className="py-3 px-4">Lần gửi gần nhất</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D9C8]">
                {subscribers.map((sub) => {
                  const isBusy = busyId === sub.id;
                  return (
                    <tr key={sub.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#2A1E17] break-all">{sub.email}</p>
                        {sub.full_name && (
                          <p className="text-xs text-[#57473D] mt-0.5">{sub.full_name}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57473D] whitespace-nowrap">
                        {SOURCE_LABELS[sub.source] ?? sub.source}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            sub.status === 'active' ? 'text-[#166534]' : 'text-[#7A6A5F]'
                          }`}
                        >
                          {sub.status === 'active' ? 'Đang nhận tin' : 'Đã hủy'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57473D] tabular-nums whitespace-nowrap">
                        {formatIsoDateVi(sub.subscribed_at)}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57473D] tabular-nums whitespace-nowrap">
                        {sub.last_notified_at ? formatIsoDateVi(sub.last_notified_at) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleStatus(sub.id, sub.status)}
                            className="px-2.5 py-1.5 rounded border border-[#E4D9C8] text-xs font-medium text-[#57473D] hover:bg-[#F2EBE0] disabled:opacity-50"
                          >
                            {sub.status === 'active' ? 'Tạm dừng' : 'Kích hoạt'}
                          </button>

                          {confirmDeleteId === sub.id ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDelete(sub.id)}
                                className="px-2.5 py-1.5 rounded bg-[#6E2220] text-[#FAF7F2] text-xs font-medium"
                              >
                                Xóa hẳn
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 text-xs text-[#7A6A5F]"
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Xóa ${sub.email}`}
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(sub.id)}
                              className="p-1.5 rounded text-[#7A6A5F] hover:text-[#6E2220] hover:bg-[#6E2220]/5"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
