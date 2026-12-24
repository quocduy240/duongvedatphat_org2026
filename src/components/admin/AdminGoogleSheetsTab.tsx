import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserPlus,
} from 'lucide-react';
import type { AdminRole } from '../../domain/entities';
import {
  getGoogleSheetsOverview,
  grantGoogleSheetReadOnlyViewer,
  lockGoogleSheetReadOnly,
  revokeGoogleSheetViewer,
  syncAllBookingsToGoogleSheet,
  type GoogleSheetsOverviewResponse,
  type GoogleSheetViewerItem,
} from '../../lib/adminApi';
import { ApiClientError } from '../../lib/publicApi';

interface AdminGoogleSheetsTabProps {
  currentRole: AdminRole;
}

type PendingConfirmAction =
  | { type: 'sync_all' }
  | { type: 'lock_readonly' }
  | { type: 'add_viewer'; email: string }
  | { type: 'revoke_viewer'; viewer: GoogleSheetViewerItem }
  | null;

function formatDateTimeVi(iso: string | null | undefined): string {
  if (!iso) return 'Chưa có';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminGoogleSheetsTab({ currentRole }: AdminGoogleSheetsTabProps) {
  const [overview, setOverview] = useState<GoogleSheetsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [viewerEmailInput, setViewerEmailInput] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [pendingAction, setPendingAction] = useState<PendingConfirmAction>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const isSuperAdmin = currentRole === 'super_admin';

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const data = await getGoogleSheetsOverview();
      setOverview(data);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể tải trạng thái đồng bộ Google Sheet.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleCopyServiceAccount = async () => {
    const email = overview?.status.service_account_email;
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleRequestAddViewer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = viewerEmailInput.trim().toLowerCase();
    if (!trimmed) return;
    setErrorMessage('');
    setSuccessMessage('');
    setPendingAction({ type: 'add_viewer', email: trimmed });
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (action.type === 'sync_all') {
        setBusyAction('sync_all');
        const res = await syncAllBookingsToGoogleSheet();
        setSuccessMessage(
          res.newly_appended > 0
            ? `Đã đồng bộ thêm ${res.newly_appended} phiếu đăng ký mới sang Google Sheet (tổng ${res.total_bookings} phiếu trong hệ thống).`
            : `Tất cả ${res.total_bookings} phiếu đăng ký hiện có đã nằm trên Google Sheet (không có dòng thiếu).`
        );
        await loadOverview();
      } else if (action.type === 'lock_readonly') {
        setBusyAction('lock_readonly');
        const res = await lockGoogleSheetReadOnly();
        setSuccessMessage(
          res.protection_applied
            ? `Đã kích hoạt khóa chỉ đọc trên trang tính "${res.sheet_tab_name}". Chỉ chủ sở hữu và hệ thống đăng ký mới có quyền chỉnh sửa.`
            : `Trang tính "${res.sheet_tab_name}" đã được bảo vệ chỉ đọc từ trước.`
        );
        await loadOverview();
      } else if (action.type === 'add_viewer') {
        setBusyAction('add_viewer');
        const added = await grantGoogleSheetReadOnlyViewer(action.email);
        setViewerEmailInput('');
        setSuccessMessage(
          `Đã chia sẻ quyền Chỉ xem (Viewer) cho ${added.email}. Người này chỉ có thể đọc thông tin và không thể chỉnh sửa.`
        );
        await loadOverview();
      } else if (action.type === 'revoke_viewer') {
        setBusyAction(`revoke_${action.viewer.id}`);
        await revokeGoogleSheetViewer(action.viewer.id);
        setSuccessMessage(`Đã thu hồi quyền xem Google Sheet của ${action.viewer.email}.`);
        await loadOverview();
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Thao tác trên Google Sheet chưa thành công.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const status = overview?.status;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#2A1E17]">
            Đồng bộ Google Sheet (Chỉ đọc cho người được chia sẻ)
          </h1>
          <p className="text-sm text-[#57473D] mt-0.5">
            Tự động ghi từng phiếu đăng ký mới vào Google Sheet trên Drive của{' '}
            <strong>{status?.owner_email ?? 'thanhthatthanhphat@gmail.com'}</strong>; người được chia
            sẻ chỉ có quyền đọc.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#2A1E17] hover:bg-[#FAF7F2] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="p-3.5 rounded-md bg-[#2E5E3E]/10 border border-[#2E5E3E]/30 text-sm text-[#2E5E3E]"
        >
          {successMessage}
        </div>
      )}

      {/* Explicit Confirmation Panel for Mutating Google Sheets / Drive Actions */}
      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="p-5 rounded-lg bg-[#FFFDF9] border-2 border-[#6E2220]/40 shadow-sm space-y-3"
        >
          <p className="font-semibold text-sm text-[#2A1E17]">
            {pendingAction.type === 'sync_all' && 'Xác nhận đồng bộ phiếu đăng ký sang Google Sheet?'}
            {pendingAction.type === 'lock_readonly' &&
              'Xác nhận khóa trang tính chỉ đọc (chống chỉnh sửa)?'}
            {pendingAction.type === 'add_viewer' &&
              `Xác nhận chia sẻ quyền Chỉ xem (Viewer) cho ${pendingAction.email}?`}
            {pendingAction.type === 'revoke_viewer' &&
              `Xác nhận thu hồi quyền xem của ${pendingAction.viewer.email}?`}
          </p>
          <p className="text-xs text-[#57473D] leading-relaxed">
            {pendingAction.type === 'sync_all' &&
              `Hệ thống sẽ đối chiếu ${overview?.total_bookings_in_db ?? 0} phiếu trong D1 với cột Mã giữ chỗ trên Google Sheet và chỉ ghi thêm những phiếu còn thiếu (không ghi trùng).`}
            {pendingAction.type === 'lock_readonly' &&
              `Hệ thống sẽ khởi tạo dòng tiêu đề chuẩn (nếu trống) và khóa toàn bộ trang tính để chỉ chủ sở hữu (${status?.owner_email ?? 'thanhthatthanhphat@gmail.com'}) và tài khoản đồng bộ tự động được chỉnh sửa.`}
            {pendingAction.type === 'add_viewer' &&
              `Người nhận (${pendingAction.email}) sẽ chỉ được cấp quyền Đọc (Viewer) trên Google Drive và không thể chỉnh sửa dữ liệu trong bảng tính.`}
            {pendingAction.type === 'revoke_viewer' &&
              `${pendingAction.viewer.email} sẽ không còn mở xem được file Google Sheet này nữa.`}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void executeConfirmedAction()}
              className="px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917]"
            >
              Xác nhận thực hiện
            </button>
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="px-4 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#57473D] hover:bg-[#FAF7F2]"
            >
              Hủy bỏ
            </button>
          </div>
        </div>
      )}

      {loading && !overview ? (
        <div className="bg-white rounded-lg border border-[#E4D9C8] p-10 text-center text-sm text-[#7A6A5F] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#6E2220]" />
          <span>Đang kiểm tra kết nối Google Sheets API...</span>
        </div>
      ) : (
        <>
          {/* Connection Status & KPI Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-[#E4D9C8] p-4">
              <p className="text-xs font-medium text-[#7A6A5F]">Trạng thái kết nối</p>
              <p className="mt-1.5 text-lg font-semibold text-[#2A1E17]">
                {status?.connected
                  ? 'Đang hoạt động'
                  : status?.configured
                    ? 'Chưa truy cập được file'
                    : 'Chưa cấu hình khóa'}
              </p>
              <p className="mt-1 text-xs text-[#57473D]">
                {status?.connected
                  ? `Trang tính: ${status.sheet_tab_name ?? 'Mặc định'}`
                  : status?.error ?? 'Cần thiết lập Cloudflare Secrets cho Google Service Account.'}
              </p>
            </div>

            <div className="bg-white rounded-lg border border-[#E4D9C8] p-4">
              <p className="text-xs font-medium text-[#7A6A5F]">Bảo vệ chỉ đọc trên Sheet</p>
              <p className="mt-1.5 text-lg font-semibold text-[#2A1E17]">
                {status?.sheet_locked_read_only ? 'Đã bật khóa chỉ đọc' : 'Chưa khóa trang tính'}
              </p>
              <p className="mt-1 text-xs text-[#57473D]">
                Chủ sở hữu: {status?.owner_email ?? 'thanhthatthanhphat@gmail.com'}
              </p>
            </div>

            <div className="bg-white rounded-lg border border-[#E4D9C8] p-4">
              <p className="text-xs font-medium text-[#7A6A5F]">Đồng bộ gần nhất</p>
              <p className="mt-1.5 text-lg font-semibold text-[#2A1E17]">
                {overview?.last_sync?.booking_code ?? 'Chưa đồng bộ'}
              </p>
              <p className="mt-1 text-xs text-[#57473D]">
                {overview?.last_sync
                  ? `${overview.last_sync.synced ? 'Thành công' : 'Thất bại'} · ${formatDateTimeVi(
                      overview.last_sync.last_synced_at
                    )}`
                  : `Hiện có ${overview?.total_bookings_in_db ?? 0} phiếu trong D1`}
              </p>
            </div>
          </div>

          {/* Setup / Connection Details & Primary Actions */}
          <div className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-[#F2EBE0] border border-[#E4D9C8] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5 text-[#6E2220]" />
                </div>
                <div>
                  <h2 className="font-semibold text-sm text-[#2A1E17]">
                    {status?.spreadsheet_title ?? 'File Google Sheet nhận danh sách đăng ký'}
                  </h2>
                  <p className="text-xs text-[#57473D] mt-0.5">
                    Mỗi khi khách gửi form giữ chỗ hoặc Ban Tổ Chức cập nhật trạng thái cọc, hệ thống
                    tự động ghi/cập nhật dòng tương ứng sang Google Sheet (dữ liệu thô chống công thức).
                  </p>
                </div>
              </div>

              {status?.spreadsheet_url && (
                <a
                  href={status.spreadsheet_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md border border-[#E4D9C8] text-xs font-medium text-[#6E2220] hover:bg-[#FAF7F2]"
                >
                  <span>Mở Google Sheet</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {status?.service_account_email ? (
              <div className="p-3.5 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#3F2F26]">
                  <span className="font-semibold text-[#2A1E17]">
                    Email hệ thống được cấp quyền Edit file Sheet:
                  </span>{' '}
                  <code className="px-1.5 py-0.5 rounded bg-white border border-[#E4D9C8] text-[#6E2220]">
                    {status.service_account_email}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyServiceAccount()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#2A1E17] hover:bg-[#F2EBE0]/50"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#2E5E3E]" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép email</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-md bg-[#F2EBE0]/70 border border-[#E4D9C8] text-xs text-[#3F2F26] space-y-2 leading-relaxed">
                <p className="font-semibold text-[#2A1E17]">
                  Hướng dẫn kích hoạt kết nối với Google Drive của thanhthatthanhphat@gmail.com:
                </p>
                <ol className="list-decimal pl-5 space-y-1">
                  <li>
                    Tạo 1 file Google Sheet mới trên Drive của{' '}
                    <strong>thanhthatthanhphat@gmail.com</strong> và lấy <code>Spreadsheet ID</code>{' '}
                    từ đường dẫn <code>/spreadsheets/d/&lt;ID&gt;/edit</code>.
                  </li>
                  <li>
                    Trong Google Cloud Console, bật <strong>Google Sheets API</strong> và{' '}
                    <strong>Google Drive API</strong>, tạo 1 <strong>Service Account</strong> (tải
                    file khóa JSON), rồi bấm <strong>Chia sẻ (Share)</strong> file Sheet với quyền{' '}
                    <strong>Người chỉnh sửa (Editor)</strong> cho email của Service Account đó.
                  </li>
                  <li>
                    Đặt 3 biến trên Cloudflare Workers Secrets:{' '}
                    <code>GOOGLE_SERVICE_ACCOUNT_EMAIL</code>,{' '}
                    <code>GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY</code> và{' '}
                    <code>GOOGLE_SHEET_ID</code>.
                  </li>
                </ol>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={!status?.connected || busyAction !== null}
                onClick={() => setPendingAction({ type: 'sync_all' })}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-50"
              >
                {busyAction === 'sync_all' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="w-3.5 h-3.5" />
                )}
                <span>Đồng bộ tất cả phiếu còn thiếu ({overview?.total_bookings_in_db ?? 0})</span>
              </button>

              {isSuperAdmin && (
                <button
                  type="button"
                  disabled={!status?.connected || busyAction !== null}
                  onClick={() => setPendingAction({ type: 'lock_readonly' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md border border-[#6E2220] text-[#6E2220] text-xs font-medium hover:bg-[#6E2220]/5 disabled:opacity-50"
                >
                  {busyAction === 'lock_readonly' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {status?.sheet_locked_read_only
                      ? 'Kiểm tra lại tiêu đề & khóa chỉ đọc'
                      : 'Tạo tiêu đề & khóa chỉ đọc trang tính'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Read-Only Viewer Sharing Management */}
          <div className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-[#F2EBE0] border border-[#E4D9C8] flex items-center justify-center shrink-0">
                <Eye className="w-5 h-5 text-[#6E2220]" />
              </div>
              <div>
                <h2 className="font-semibold text-sm text-[#2A1E17]">
                  Quản lý người được chia sẻ (Chỉ đọc — không được chỉnh sửa)
                </h2>
                <p className="text-xs text-[#57473D] mt-0.5">
                  Mọi email được chia sẻ từ đây luôn bị cố định ở quyền{' '}
                  <strong>Người xem (Viewer / reader)</strong> để theo dõi danh sách đăng ký mà không
                  thể sửa hoặc xóa dữ liệu.
                </p>
              </div>
            </div>

            {isSuperAdmin && status?.connected && (
              <form
                onSubmit={handleRequestAddViewer}
                className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center"
              >
                <input
                  type="email"
                  required
                  value={viewerEmailInput}
                  onChange={(e) => setViewerEmailInput(e.target.value)}
                  placeholder="Nhập Gmail cần chia sẻ quyền Chỉ xem..."
                  className="flex-1 min-h-[42px] px-3.5 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null || !viewerEmailInput.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[42px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-50"
                >
                  {busyAction === 'add_viewer' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  <span>Chia sẻ quyền Chỉ xem</span>
                </button>
              </form>
            )}

            {overview?.viewers_error ? (
              <p className="text-xs text-[#965310] bg-[#FAF7F2] border border-[#E4D9C8] rounded-md p-3">
                {overview.viewers_error}
              </p>
            ) : overview && overview.viewers.length > 0 ? (
              <div className="overflow-x-auto border border-[#E4D9C8] rounded-md">
                <table className="min-w-full divide-y divide-[#E4D9C8] text-xs">
                  <thead className="bg-[#FAF7F2]">
                    <tr>
                      <th className="px-3.5 py-2.5 text-left font-semibold text-[#57473D]">
                        Tài khoản / Email
                      </th>
                      <th className="px-3.5 py-2.5 text-left font-semibold text-[#57473D]">
                        Quyền trên Google Drive
                      </th>
                      {isSuperAdmin && (
                        <th className="px-3.5 py-2.5 text-right font-semibold text-[#57473D]">
                          Thao tác
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D9C8]/70 bg-white">
                    {overview.viewers.map((v) => {
                      const isOwnerOrSystem =
                        v.role === 'owner' ||
                        v.email.toLowerCase() === (status?.owner_email ?? '').toLowerCase() ||
                        v.email.toLowerCase() ===
                          (status?.service_account_email ?? '').toLowerCase();

                      return (
                        <tr key={v.id}>
                          <td className="px-3.5 py-2.5 text-[#2A1E17]">
                            <div className="font-medium">{v.email}</div>
                            {v.display_name && (
                              <div className="text-[11px] text-[#7A6A5F]">{v.display_name}</div>
                            )}
                          </td>
                          <td className="px-3.5 py-2.5">
                            {v.role === 'owner' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#6E2220]/10 text-[#6E2220] font-medium">
                                <ShieldCheck className="w-3 h-3" />
                                Chủ sở hữu
                              </span>
                            ) : v.email.toLowerCase() ===
                              (status?.service_account_email ?? '').toLowerCase() ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#C9963B]/15 text-[#7A5414] font-medium">
                                Hệ thống ghi tự động (Editor)
                              </span>
                            ) : v.role === 'reader' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2E5E3E]/10 text-[#2E5E3E] font-medium">
                                <Eye className="w-3 h-3" />
                                Chỉ xem (Read-Only)
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#965310]/15 text-[#965310] font-medium">
                                {v.role} (nên đổi về Chỉ xem)
                              </span>
                            )}
                          </td>
                          {isSuperAdmin && (
                            <td className="px-3.5 py-2.5 text-right">
                              {isOwnerOrSystem ? (
                                <span className="text-[11px] text-[#9A8B7E]">Cố định</span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() =>
                                    setPendingAction({ type: 'revoke_viewer', viewer: v })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E4D9C8] text-[#6E2220] hover:bg-[#6E2220]/5 disabled:opacity-50"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Thu hồi</span>
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[#7A6A5F]">
                {status?.connected
                  ? 'Chưa có danh sách người được chia sẻ nào ngoài chủ sở hữu.'
                  : 'Danh sách người được chia sẻ sẽ hiển thị sau khi kết nối Google Sheet thành công.'}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
