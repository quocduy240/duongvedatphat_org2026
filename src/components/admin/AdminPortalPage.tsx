import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarRange,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Map,
  Menu,
  RefreshCw,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type { DashboardSummary } from '../../domain/entities';
import {
  getAdminAuthStatus,
  getDashboardSummary,
  logoutAdmin,
  type AdminAuthStatusResponse,
  type AdminSessionUser,
} from '../../lib/adminApi';
import { ApiClientError, formatVnd } from '../../lib/publicApi';
import { LotusMark } from '../BuddhistMotifs';
import { AdminAuthScreen } from './AdminAuthScreen';
import { AdminBookingsTab } from './AdminBookingsTab';
import { AdminCmsTab } from './AdminCmsTab';
import { AdminCrmTab } from './AdminCrmTab';
import { AdminDeparturesTab } from './AdminDeparturesTab';
import { AdminGoogleSheetsTab } from './AdminGoogleSheetsTab';
import { AdminItineraryTab } from './AdminItineraryTab';
import { AdminSubscribersTab } from './AdminSubscribersTab';
import { AdminSuperUsersTab } from './AdminSuperUsersTab';
import { AdminWebhooksTab } from './AdminWebhooksTab';

type AdminTabId =
  | 'dashboard'
  | 'departures'
  | 'itinerary'
  | 'bookings'
  | 'crm'
  | 'subscribers'
  | 'sheets'
  | 'webhooks'
  | 'cms'
  | 'super_users';

interface AdminPortalPageProps {
  onNavigatePublic: () => void;
}

export function AdminPortalPage({ onNavigatePublic }: AdminPortalPageProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatusResponse | null>(null);
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [offlineMessage, setOfflineMessage] = useState<string | null>(null);
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const checkAuth = useCallback(async () => {
    setCheckingAuth(true);
    setOfflineMessage(null);
    setServerErrorMessage(null);
    try {
      const status = await getAdminAuthStatus();
      setAuthStatus(status);
      if (status.authenticated && status.admin) {
        setAdminUser(status.admin);
        try {
          window.localStorage.setItem('dvdp_last_admin_email', status.admin.email);
          window.sessionStorage.removeItem('dvdp_admin_logged_out');
          window.sessionStorage.removeItem('dvdp_google_silent_attempted');
        } catch {
          // Ignore storage restrictions
        }
      } else {
        setAdminUser(null);
      }
    } catch (err) {
      setAdminUser(null);
      if (err instanceof ApiClientError && err.isNetworkOrOffline) {
        setOfflineMessage(err.message);
      } else {
        setServerErrorMessage(
          err instanceof Error ? err.message : 'Không thể kiểm tra trạng thái phiên quản trị.'
        );
      }
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await getDashboardSummary();
      setSummary(data);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (adminUser) {
      void loadSummary();
    }
  }, [adminUser, loadSummary]);

  const handleLogout = async () => {
    try {
      window.sessionStorage.setItem('dvdp_admin_logged_out', '1');
      window.sessionStorage.removeItem('dvdp_google_silent_attempted');
    } catch {
      // Ignore storage restrictions
    }
    try {
      await logoutAdmin();
    } catch {
      // Clear local session regardless
    }
    setAdminUser(null);
    setSummary(null);
    await checkAuth();
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-sm text-[#57473D]">
          <Loader2 className="w-5 h-5 animate-spin text-[#6E2220]" />
          <span>Đang kiểm tra phiên đăng nhập Ban Tổ Chức...</span>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <AdminAuthScreen
        authStatus={authStatus}
        offlineMessage={offlineMessage}
        serverErrorMessage={serverErrorMessage}
        onRetryConnection={() => void checkAuth()}
        onNavigatePublic={onNavigatePublic}
      />
    );
  }

  const navItems: Array<{
    id: AdminTabId;
    label: string;
    icon: typeof LayoutDashboard;
    superOnly?: boolean;
  }> = [
    { id: 'dashboard', label: 'Tổng quan đoàn', icon: LayoutDashboard },
    { id: 'departures', label: 'Các đợt khởi hành', icon: CalendarRange },
    { id: 'itinerary', label: 'Lịch trình & PDF', icon: Map },
    { id: 'bookings', label: 'Phiếu giữ chỗ & Visa', icon: ClipboardList },
    { id: 'crm', label: 'Khách hàng CRM', icon: Users },
    { id: 'subscribers', label: 'Email nhận lịch trình', icon: Mail },
    { id: 'sheets', label: 'Google Sheet', icon: FileSpreadsheet },
    { id: 'webhooks', label: 'Đối soát chuyển khoản', icon: CreditCard },
    { id: 'cms', label: 'Nội dung & Cẩm nang', icon: BookOpen },
    { id: 'super_users', label: 'Quản trị & Nhật ký', icon: Shield, superOnly: true },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.superOnly || adminUser.role === 'super_admin'
  );

  const currentTabTitle =
    visibleNavItems.find((i) => i.id === activeTab)?.label ?? 'Tổng quan đoàn';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2A1E17] flex">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden lg:flex lg:flex-col w-[248px] shrink-0 bg-[#4A1715] text-[#F2EBE0] border-r border-[#6E2220]">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-[#FAF7F2]/15">
          <LotusMark className="w-6 h-6 text-[#DFB262] shrink-0" />
          <div className="min-w-0">
            <p className="font-serif text-lg font-semibold leading-none text-[#FAF7F2] truncate">
              Đường Về Đất Phật
            </p>
            <p className="text-[11px] text-[#DFB262] mt-1">Ban Tổ Chức · Xuân 2027</p>
          </div>
        </div>

        <nav aria-label="Danh mục quản trị" className="flex-1 p-3 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[42px] rounded-md text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#FAF7F2]/15 text-white'
                    : 'text-[#E7DAC9] hover:bg-[#FAF7F2]/8 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 text-[#DFB262] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#FAF7F2]/15 space-y-3 text-xs">
          <div>
            <p className="font-semibold text-[#FAF7F2] truncate">{adminUser.full_name}</p>
            <p className="text-[#E7DAC9]/80 truncate">{adminUser.email}</p>
            <p className="mt-1 text-[11px] text-[#DFB262]">
              {adminUser.role === 'super_admin' ? 'Quyền SuperAdmin' : 'Quyền Admin'}
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigatePublic}
            className="w-full inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#FAF7F2]/20 text-[#FAF7F2] hover:bg-[#FAF7F2]/10 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Xem trang công khai</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-[#2A1E17]/60"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <div
            className="w-64 bg-[#4A1715] text-[#F2EBE0] flex flex-col h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#FAF7F2]/15">
              <span className="font-serif text-lg font-semibold text-[#FAF7F2]">Quản trị đoàn</span>
              <button
                type="button"
                aria-label="Đóng menu quản trị"
                onClick={() => setMobileSidebarOpen(false)}
                className="w-8 h-8 rounded flex items-center justify-center text-[#FAF7F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-md text-sm font-medium text-left ${
                      active ? 'bg-[#FAF7F2]/15 text-white' : 'text-[#E7DAC9]'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#DFB262]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#FAF7F2]/15 text-xs space-y-2">
              <p className="text-[#FAF7F2] font-medium truncate">{adminUser.email}</p>
              <button
                type="button"
                onClick={onNavigatePublic}
                className="inline-flex items-center gap-1.5 text-[#DFB262]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Về trang công khai</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb left, account & sign-out right */}
        <header className="h-14 sm:h-16 bg-white border-b border-[#E4D9C8] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Mở menu quản trị"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden w-9 h-9 rounded-md border border-[#E4D9C8] flex items-center justify-center text-[#2A1E17]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#7A6A5F] truncate">
                duongvedatphat.org / Quản trị /{' '}
                <span className="font-semibold text-[#2A1E17]">{currentTabTitle}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-[#57473D]">
              {adminUser.email}
            </span>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border border-[#E4D9C8] text-xs font-medium text-[#6E2220] hover:bg-[#FAF7F2] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* Tab 1: Overview Dashboard */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                    Tổng quan đoàn Hành Hương Đầu Xuân 2027
                  </h1>
                  <p className="text-xs sm:text-sm text-[#57473D] mt-0.5">
                    Khởi hành 02/03 – 14/03/2027 (DL) · 25/01 – 07/02 Đinh Mùi (ÂL)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadSummary()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#57473D] hover:bg-[#F2EBE0]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingSummary ? 'animate-spin' : ''}`} />
                  <span>Cập nhật số liệu</span>
                </button>
              </div>

              {summary ? (
                <>
                  {/* 4 Single-Elevation KPI Tiles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
                      <p className="text-xs font-medium text-[#7A6A5F] flex items-center justify-between">
                        <span>Số ghế đã ghi danh</span>
                        <Users className="w-4 h-4 text-[#965310]" />
                      </p>
                      <p className="mt-2 font-serif text-3xl font-semibold text-[#2A1E17] tabular-nums">
                        {summary.booked_seats} / {summary.max_seats}
                      </p>
                      <p className="mt-1 text-xs text-[#166534] tabular-nums">
                        Còn trống {summary.remaining_seats} chỗ
                      </p>
                    </div>

                    <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
                      <p className="text-xs font-medium text-[#7A6A5F]">Phiếu giữ chỗ</p>
                      <p className="mt-2 font-serif text-3xl font-semibold text-[#2A1E17] tabular-nums">
                        {summary.total_bookings}
                      </p>
                      <p className="mt-1 text-xs text-[#57473D] tabular-nums">
                        {summary.confirmed_bookings} đã xác nhận ·{' '}
                        <span className="text-[#92400E] font-medium">
                          {summary.pending_bookings} chờ duyệt
                        </span>
                      </p>
                    </div>

                    <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
                      <p className="text-xs font-medium text-[#7A6A5F]">Kinh phí đã thu</p>
                      <p className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#6E2220] tabular-nums">
                        {formatVnd(summary.total_collected_vnd)}
                      </p>
                      <p className="mt-1 text-xs text-[#57473D] tabular-nums">
                        Dự kiến: {formatVnd(summary.total_expected_vnd)}
                      </p>
                    </div>

                    <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
                      <p className="text-xs font-medium text-[#7A6A5F] flex items-center justify-between">
                        <span>Cảnh báo Hộ chiếu (&lt;6 tháng)</span>
                        <AlertTriangle
                          className={`w-4 h-4 ${
                            summary.passport_warnings_count > 0 ? 'text-[#92400E]' : 'text-[#166534]'
                          }`}
                        />
                      </p>
                      <p className="mt-2 font-serif text-3xl font-semibold text-[#2A1E17] tabular-nums">
                        {summary.passport_warnings_count}
                      </p>
                      <p className="mt-1 text-xs text-[#57473D]">
                        Hành giả cần bổ sung / gia hạn hộ chiếu
                      </p>
                    </div>
                  </div>

                  {/* Phase 1 & Phase 2 Breakdown + Quick Navigation */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-3">
                      <h2 className="font-semibold text-sm text-[#2A1E17]">
                        Phân bổ thu thực tế theo Đợt
                      </h2>
                      <dl className="divide-y divide-[#E4D9C8] text-sm">
                        <div className="py-2.5 flex items-center justify-between">
                          <dt className="text-[#57473D]">Đợt 1 (Đặt cọc 15.000.000 VNĐ/khách)</dt>
                          <dd className="font-semibold text-[#2A1E17] tabular-nums">
                            {formatVnd(summary.collected_phase1_vnd)}
                          </dd>
                        </div>
                        <div className="py-2.5 flex items-center justify-between">
                          <dt className="text-[#57473D]">Đợt 2 (Hoàn tất 13.000.000 VNĐ/khách)</dt>
                          <dd className="font-semibold text-[#2A1E17] tabular-nums">
                            {formatVnd(summary.collected_phase2_vnd)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="bg-white rounded-lg border border-[#E4D9C8] p-5 flex flex-col justify-between gap-4">
                      <div>
                        <h2 className="font-semibold text-sm text-[#2A1E17]">
                          Thao tác điều hành nhanh
                        </h2>
                        <p className="text-xs text-[#57473D] mt-1 leading-relaxed">
                          Xác nhận phiếu mới, ghi nhận chuyển khoản, kiểm tra hạn hộ chiếu 6 tháng
                          hoặc đóng gói Visa Pack ZIP nộp lãnh sự.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab('bookings')}
                          className="px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917]"
                        >
                          Mở danh sách Phiếu &amp; Visa Pack
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('webhooks')}
                          className="px-4 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] text-xs font-medium text-[#2A1E17] hover:bg-[#FAF7F2]"
                        >
                          Xem đối soát VietQR
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('itinerary')}
                          className="px-4 py-2 min-h-[40px] rounded-md border border-[#DFB262] bg-[#FAF7F2] text-xs font-medium text-[#6E2220] hover:bg-[#F2EBE0]"
                        >
                          Soạn Lịch trình &amp; Bản PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('cms')}
                          className="px-4 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] text-xs font-medium text-[#2A1E17] hover:bg-[#FAF7F2]"
                        >
                          Cập nhật Cẩm nang / Thông báo
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-lg border border-[#E4D9C8] p-8 text-center text-sm text-[#7A6A5F]">
                  Đang tải bảng tổng quan...
                </div>
              )}
            </div>
          )}

          {activeTab === 'departures' && (
            <AdminDeparturesTab onDataMutated={() => void loadSummary()} />
          )}

          {activeTab === 'itinerary' && (
            <AdminItineraryTab onDataMutated={() => void loadSummary()} />
          )}

          {activeTab === 'bookings' && (
            <AdminBookingsTab onDataMutated={() => void loadSummary()} />
          )}

          {activeTab === 'crm' && <AdminCrmTab />}

          {activeTab === 'subscribers' && <AdminSubscribersTab />}

          {activeTab === 'sheets' && <AdminGoogleSheetsTab currentRole={adminUser.role} />}

          {activeTab === 'webhooks' && <AdminWebhooksTab />}

          {activeTab === 'cms' && (
            <AdminCmsTab onDataMutated={() => void loadSummary()} />
          )}

          {activeTab === 'super_users' && adminUser.role === 'super_admin' && (
            <AdminSuperUsersTab />
          )}
        </main>
      </div>
    </div>
  );
}
