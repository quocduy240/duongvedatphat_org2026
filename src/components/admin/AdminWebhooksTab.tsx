import { useState, useEffect, useCallback } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type {
  PaymentWebhookEventEntity,
  PaymentWebhookProcessStatus,
} from '../../domain/entities';
import { listPaymentWebhooks } from '../../lib/adminApi';
import { formatVnd } from '../../lib/publicApi';

function WebhookStatusBadge({ status }: { status: PaymentWebhookProcessStatus }) {
  const map: Record<PaymentWebhookProcessStatus, { label: string; cls: string }> = {
    matched: {
      label: 'Khớp tự động',
      cls: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    },
    manual_review: {
      label: 'Cần đối soát thủ công',
      cls: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    },
    ignored_duplicate: {
      label: 'Trùng lặp (Đã bỏ qua)',
      cls: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
    },
    invalid_amount: {
      label: 'Số tiền không hợp lệ',
      cls: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    },
    received: {
      label: 'Đã tiếp nhận',
      cls: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
    },
  };
  const info = map[status] ?? map.received;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${info.cls}`}>
      {info.label}
    </span>
  );
}

export function AdminWebhooksTab() {
  const [events, setEvents] = useState<PaymentWebhookEventEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentWebhookProcessStatus>('all');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listPaymentWebhooks(80);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải nhật ký đối soát chuyển khoản.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const filtered = events.filter((ev) =>
    statusFilter === 'all' ? true : ev.process_status === statusFilter
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E4D9C8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-sm text-[#2A1E17]">
            Nhật ký Webhook Đối soát Chuyển khoản (SePay / Casso)
          </h3>
          <p className="text-xs text-[#7A6A5F] mt-0.5">
            Giao dịch có mã <code>DP26-XXXX</code> sẽ tự động cộng tiền; giao dịch sai/thiếu mã sẽ
            đánh dấu <strong>Cần đối soát thủ công</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Lọc trạng thái webhook"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | PaymentWebhookProcessStatus)
            }
            className="min-h-[38px] px-3 rounded-md border border-[#D8CBB8] text-xs bg-white"
          >
            <option value="all">Tất cả giao dịch</option>
            <option value="manual_review">Cần đối soát thủ công</option>
            <option value="matched">Khớp tự động</option>
            <option value="ignored_duplicate">Trùng lặp</option>
            <option value="invalid_amount">Số tiền không hợp lệ</option>
          </select>

          <button
            type="button"
            onClick={() => void loadEvents()}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#E4D9C8] text-xs font-medium text-[#57473D] hover:bg-[#FAF7F2]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-[#FEE2E2] border border-[#FECACA] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#7A6A5F] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#6E2220]" />
            <span>Đang tải nhật ký giao dịch...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#7A6A5F]">
            Chưa ghi nhận giao dịch webhook ngân hàng nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4D9C8] bg-[#FAF7F2] text-xs font-semibold text-[#57473D]">
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Nguồn</th>
                  <th className="py-3 px-4">Mã GD ngân hàng</th>
                  <th className="py-3 px-4">Mã giữ chỗ</th>
                  <th className="py-3 px-4 text-right">Số tiền</th>
                  <th className="py-3 px-4">Kết quả xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D9C8]/75">
                {filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#FAF7F2]/70">
                    <td className="py-3 px-4 text-xs text-[#57473D] tabular-nums whitespace-nowrap">
                      {new Date(ev.received_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#2A1E17]">{ev.provider}</td>
                    <td className="py-3 px-4 text-xs font-mono text-[#57473D]">{ev.external_tx_id}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#6E2220]">
                      {ev.booking_code || '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#2A1E17] whitespace-nowrap">
                      {formatVnd(ev.amount_vnd)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <WebhookStatusBadge status={ev.process_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
