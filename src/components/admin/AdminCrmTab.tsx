import { Fragment, useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, RefreshCw, Search, Users } from 'lucide-react';
import type { CrmContactsOverview } from '../../domain/entities';
import { listAdminCrmContacts } from '../../lib/adminApi';
import {
  formatIsoDateVi,
  formatVnd,
  getBookingStatusLabel,
  getPaymentStatusLabel,
} from '../../lib/publicApi';

export function AdminCrmTab() {
  const [overview, setOverview] = useState<CrmContactsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyReturning, setOnlyReturning] = useState(false);
  const [expandedPhone, setExpandedPhone] = useState<string | null>(null);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminCrmContacts({
        q: searchQuery || undefined,
        returning: onlyReturning,
      });
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh bạ CRM hành giả.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, onlyReturning]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadContacts();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadContacts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
            Khách hàng &amp; Hành giả (CRM gộp theo SĐT)
          </h1>
          <p className="text-xs sm:text-sm text-[#57473D] mt-0.5">
            Tự động gộp các phiếu giữ chỗ xuyên nhiều đợt khởi hành theo số điện thoại chuẩn Việt
            Nam (+84 / 84 / 0) để nhận diện đồng đạo thân quen.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadContacts()}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#57473D] hover:bg-[#F2EBE0] whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới CRM</span>
        </button>
      </div>

      {/* 3 Single-Elevation KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
          <p className="text-xs font-medium text-[#7A6A5F] flex items-center justify-between">
            <span>Tổng liên hệ duy nhất</span>
            <Users className="w-4 h-4 text-[#965310]" />
          </p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#2A1E17] tabular-nums">
            {overview?.total_unique_contacts ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#57473D]">Gộp tự động theo SĐT chuẩn hóa</p>
        </div>

        <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
          <p className="text-xs font-medium text-[#7A6A5F]">Đồng đạo đi từ 2 chuyến trở lên</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#6E2220] tabular-nums">
            {overview?.returning_contacts ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#57473D]">Hành giả tái hành hương / đăng ký nhiều đợt</p>
        </div>

        <div className="bg-white rounded-lg border border-[#E4D9C8] p-5">
          <p className="text-xs font-medium text-[#7A6A5F]">Tổng kinh phí đã thu qua các đợt</p>
          <p className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#166534] tabular-nums">
            {formatVnd(overview?.total_paid_vnd ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#57473D]">Không tính các phiếu đã hủy</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7A6A5F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo họ tên, SĐT, email, mã phiếu (DP26-...)..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-md border border-[#D8CBB8] text-xs sm:text-sm text-[#2A1E17]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#2A1E17] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={onlyReturning}
            onChange={(e) => setOnlyReturning(e.target.checked)}
            className="w-4 h-4 accent-[#6E2220]"
          />
          <span>Chỉ hiện hành giả đi ≥ 2 chuyến</span>
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-xs sm:text-sm text-[#6E2220]"
        >
          {error}
        </div>
      )}

      {/* Contacts Table */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden">
        {loading && !overview ? (
          <div className="p-8 text-center text-sm text-[#7A6A5F]">Đang tải danh bạ CRM...</div>
        ) : !overview || overview.contacts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#7A6A5F]">
            Không có liên hệ nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[#7A6A5F] text-xs">
                  <th className="py-3 px-4 font-medium w-8" aria-label="Mở rộng" />
                  <th className="py-3 px-4 font-medium">Họ tên / Pháp danh</th>
                  <th className="py-3 px-4 font-medium">SĐT chuẩn hóa</th>
                  <th className="py-3 px-4 font-medium">Số chuyến</th>
                  <th className="py-3 px-4 font-medium">Tổng người</th>
                  <th className="py-3 px-4 font-medium">Đã đóng / Cam kết</th>
                  <th className="py-3 px-4 font-medium">Lần đăng ký gần nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D9C8]">
                {overview.contacts.map((contact) => {
                  const expanded = expandedPhone === contact.normalized_phone;
                  return (
                    <Fragment key={contact.normalized_phone}>
                      <tr
                        onClick={() =>
                          setExpandedPhone(expanded ? null : contact.normalized_phone)
                        }
                        className="hover:bg-[#FAF7F2]/70 cursor-pointer"
                      >
                        <td className="py-3.5 px-4 text-[#7A6A5F]">
                          {expanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#2A1E17]">
                            {contact.primary_name}
                            {contact.is_returning_pilgrim && (
                              <span className="ml-2 text-[11px] font-medium text-[#965310]">
                                · Đồng đạo thân quen
                              </span>
                            )}
                          </p>
                          {contact.email && (
                            <p className="text-[11px] text-[#7A6A5F] mt-0.5">{contact.email}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#2A1E17] tabular-nums">
                          {contact.normalized_phone}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <span className="font-semibold text-[#6E2220]">
                            {contact.trip_count}
                          </span>
                          <span className="text-xs text-[#7A6A5F]">
                            {' '}
                            ({contact.bookings.length} phiếu)
                          </span>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-medium text-[#2A1E17]">
                          {contact.total_pilgrims} người
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <p className="font-semibold text-[#166534]">
                            {formatVnd(contact.total_paid_vnd)}
                          </p>
                          <p className="text-[11px] text-[#7A6A5F]">
                            / {formatVnd(contact.total_committed_vnd)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#57473D] tabular-nums">
                          {formatIsoDateVi(contact.last_booking_at)}
                        </td>
                      </tr>

                      {expanded && (
                        <tr className="bg-[#FAF7F2]/80">
                          <td colSpan={7} className="px-6 py-4">
                            <p className="text-xs font-semibold text-[#965310] mb-2">
                              Lịch sử phiếu giữ chỗ qua các đợt ({contact.bookings.length} phiếu)
                            </p>
                            <div className="divide-y divide-[#E4D9C8] border-y border-[#E4D9C8] bg-white rounded">
                              {contact.bookings.map((b) => (
                                <div
                                  key={b.booking_id}
                                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                                    <span className="font-semibold text-[#6E2220]">
                                      {b.booking_code}
                                    </span>
                                    <span className="text-[#7A6A5F]">Đợt {b.departure_code}</span>
                                    <span className="text-[#2A1E17]">
                                      {b.pilgrim_count} người
                                    </span>
                                    <span className="text-[#57473D]">
                                      {getBookingStatusLabel(b.booking_status)} ·{' '}
                                      {getPaymentStatusLabel(b.payment_status)}
                                    </span>
                                  </div>
                                  <div className="tabular-nums text-right">
                                    <span className="font-semibold text-[#166534]">
                                      {formatVnd(b.paid_amount_vnd)}
                                    </span>
                                    <span className="text-[#7A6A5F]">
                                      {' '}
                                      / {formatVnd(b.total_amount_vnd)} ·{' '}
                                      {formatIsoDateVi(b.created_at)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
