import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Copy, Loader2, Plus, RefreshCw, Star, X } from 'lucide-react';
import type {
  DeparturePublicSummary,
  DepartureStatus,
  TourTemplateEntity,
} from '../../domain/entities';
import {
  cloneAdminDeparture,
  listAdminDepartures,
  updateAdminDeparture,
} from '../../lib/adminApi';
import { formatVnd } from '../../lib/publicApi';

interface AdminDeparturesTabProps {
  onDataMutated?: () => void;
}

const STATUS_LABELS: Record<DepartureStatus, string> = {
  open: 'Đang mở nhận chỗ',
  waitlist: 'Danh sách chờ',
  closed: 'Đã chốt đoàn',
  completed: 'Đã hoàn thành',
};

export function AdminDeparturesTab({ onDataMutated }: AdminDeparturesTabProps) {
  const [departures, setDepartures] = useState<DeparturePublicSummary[]>([]);
  const [templates, setTemplates] = useState<TourTemplateEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Clone modal/panel state
  const [cloneSource, setCloneSource] = useState<{
    id: string;
    label: string;
    price_vnd: number;
    deposit_1_vnd: number;
    deposit_2_vnd: number;
    max_seats: number;
    contact_name: string;
    contact_phone: string;
  } | null>(null);
  const [newCode, setNewCode] = useState('');
  const [startDate, setStartDate] = useState('2027-02-20');
  const [endDate, setEndDate] = useState('2027-03-03');
  const [lunarLabel, setLunarLabel] = useState('');
  const [priceVnd, setPriceVnd] = useState('25000000');
  const [deposit1Vnd, setDeposit1Vnd] = useState('15000000');
  const [deposit2Vnd, setDeposit2Vnd] = useState('10000000');
  const [maxSeats, setMaxSeats] = useState('30');
  const [cloning, setCloning] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminDepartures();
      setDepartures(data.departures);
      setTemplates(data.templates);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách các đợt khởi hành.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCloneFromDeparture = (dep: DeparturePublicSummary) => {
    setCloneSource({
      id: dep.id,
      label: `Đợt ${dep.departure_code} (${dep.solar_dates_label})`,
      price_vnd: dep.price_vnd,
      deposit_1_vnd: dep.deposit_1_vnd,
      deposit_2_vnd: dep.deposit_2_vnd,
      max_seats: dep.max_seats,
      contact_name: dep.contact_name,
      contact_phone: dep.contact_phone,
    });
    setNewCode('');
    setPriceVnd(String(dep.price_vnd));
    setDeposit1Vnd(String(dep.deposit_1_vnd));
    setDeposit2Vnd(String(dep.deposit_2_vnd));
    setMaxSeats(String(dep.max_seats));
    setLunarLabel('');
    setNotice('');
    setError('');
  };

  const openCloneFromTemplate = (tpl: TourTemplateEntity) => {
    setCloneSource({
      id: tpl.id,
      label: `Mẫu tour: ${tpl.title}`,
      price_vnd: tpl.default_price_vnd,
      deposit_1_vnd: tpl.default_deposit_1_vnd,
      deposit_2_vnd: tpl.default_deposit_2_vnd,
      max_seats: 30,
      contact_name: 'Tịnh Thanh',
      contact_phone: '0388 770 353',
    });
    setNewCode('');
    setPriceVnd(String(tpl.default_price_vnd));
    setDeposit1Vnd(String(tpl.default_deposit_1_vnd));
    setDeposit2Vnd(String(tpl.default_deposit_2_vnd));
    setMaxSeats('30');
    setLunarLabel('');
    setNotice('');
    setError('');
  };

  const handleCloneSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cloneSource) return;
    setCloning(true);
    setError('');
    setNotice('');
    try {
      const created = await cloneAdminDeparture(cloneSource.id, {
        departure_code: newCode.trim().toUpperCase(),
        start_date_solar: startDate,
        end_date_solar: endDate,
        date_lunar_label: lunarLabel.trim() || undefined,
        price_vnd: Number(priceVnd),
        deposit_1_vnd: Number(deposit1Vnd),
        deposit_2_vnd: Number(deposit2Vnd),
        max_seats: Number(maxSeats),
        status: 'open',
        contact_name: cloneSource.contact_name,
        contact_phone: cloneSource.contact_phone,
      });
      setNotice(
        `Đã nhân bản thành công đợt ${created.departure_code} (${created.solar_dates_label}) mà không ảnh hưởng dữ liệu đợt cũ.`
      );
      setCloneSource(null);
      await loadData();
      onDataMutated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nhân bản đợt khởi hành thất bại.');
    } finally {
      setCloning(false);
    }
  };

  const handleStatusChange = async (dep: DeparturePublicSummary, nextStatus: DepartureStatus) => {
    setUpdatingId(dep.id);
    setError('');
    setNotice('');
    try {
      await updateAdminDeparture(dep.id, { status: nextStatus });
      setNotice(`Đã cập nhật trạng thái đợt ${dep.departure_code} thành "${STATUS_LABELS[nextStatus]}".`);
      await loadData();
      onDataMutated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái đợt.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleFeatured = async (dep: DeparturePublicSummary) => {
    setUpdatingId(dep.id);
    setError('');
    try {
      await updateAdminDeparture(dep.id, { is_featured: !dep.is_featured });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái nổi bật.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
            Quản lý các đợt khởi hành
          </h1>
          <p className="text-xs sm:text-sm text-[#57473D] mt-0.5">
            Mở đợt hành hương mới bằng cách nhân bản lịch trình chuẩn mà vẫn tách biệt hoàn toàn hồ
            sơ và công nợ từng đoàn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {templates[0] && (
            <button
              type="button"
              onClick={() => openCloneFromTemplate(templates[0])}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo đợt mới từ mẫu 12 ngày</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#57473D] hover:bg-[#F2EBE0] whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </button>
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
        <div className="p-3.5 rounded-md bg-[#166534]/8 border border-[#166534]/30 text-xs sm:text-sm text-[#166534]">
          {notice}
        </div>
      )}

      {/* Clone Form Panel */}
      {cloneSource && (
        <form
          onSubmit={handleCloneSubmit}
          className="bg-white rounded-lg border border-[#C9963B] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#E4D9C8] pb-3">
            <div>
              <p className="text-xs font-medium text-[#965310]">Nhân bản đợt khởi hành mới</p>
              <h2 className="font-serif text-xl font-semibold text-[#2A1E17]">
                Sao chép từ: {cloneSource.label}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCloneSource(null)}
              aria-label="Đóng biểu mẫu nhân bản"
              className="w-8 h-8 rounded border border-[#E4D9C8] flex items-center justify-center text-[#57473D] hover:bg-[#FAF7F2]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
            <div>
              <label htmlFor="clone-code" className="block font-medium text-[#2A1E17]">
                Mã đợt mới <span className="text-[#6E2220]">*</span>
              </label>
              <input
                id="clone-code"
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="VD: DP27TET"
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8] uppercase tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="clone-start" className="block font-medium text-[#2A1E17]">
                Ngày khởi hành (DL) <span className="text-[#6E2220]">*</span>
              </label>
              <input
                id="clone-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="clone-end" className="block font-medium text-[#2A1E17]">
                Ngày kết thúc (DL) <span className="text-[#6E2220]">*</span>
              </label>
              <input
                id="clone-end"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="clone-lunar" className="block font-medium text-[#2A1E17]">
                Nhãn ngày Âm lịch
              </label>
              <input
                id="clone-lunar"
                type="text"
                value={lunarLabel}
                onChange={(e) => setLunarLabel(e.target.value)}
                placeholder="VD: 15/01 – 26/01 ÂL"
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8]"
              />
            </div>

            <div>
              <label htmlFor="clone-price" className="block font-medium text-[#2A1E17]">
                Trọn gói (VNĐ)
              </label>
              <input
                id="clone-price"
                type="number"
                min={1000000}
                step={100000}
                required
                value={priceVnd}
                onChange={(e) => setPriceVnd(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="clone-dep1" className="block font-medium text-[#2A1E17]">
                Cọc Đợt 1 (VNĐ)
              </label>
              <input
                id="clone-dep1"
                type="number"
                min={0}
                step={100000}
                required
                value={deposit1Vnd}
                onChange={(e) => setDeposit1Vnd(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="clone-dep2" className="block font-medium text-[#2A1E17]">
                Hoàn tất Đợt 2 (VNĐ)
              </label>
              <input
                id="clone-dep2"
                type="number"
                min={0}
                step={100000}
                required
                value={deposit2Vnd}
                onChange={(e) => setDeposit2Vnd(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="clone-seats" className="block font-medium text-[#2A1E17]">
                Số ghế tối đa
              </label>
              <input
                id="clone-seats"
                type="number"
                min={1}
                max={500}
                required
                value={maxSeats}
                onChange={(e) => setMaxSeats(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-2 rounded-md border border-[#D8CBB8] tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCloneSource(null)}
              className="px-4 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] text-xs font-medium text-[#57473D] hover:bg-[#FAF7F2]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={cloning}
              className="inline-flex items-center gap-1.5 px-5 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60"
            >
              {cloning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Xác nhận nhân bản đợt mới</span>
            </button>
          </div>
        </form>
      )}

      {/* Departures Table */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#7A6A5F]">
            Đang tải danh sách đợt khởi hành...
          </div>
        ) : departures.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#7A6A5F]">
            Chưa có đợt khởi hành nào trong bảng departures. Hãy chạy seed_v3.sql hoặc bấm "Tạo
            đợt mới" phía trên.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[#7A6A5F] text-xs">
                  <th className="py-3 px-4 font-medium">Mã đợt</th>
                  <th className="py-3 px-4 font-medium">Thời gian (DL / ÂL)</th>
                  <th className="py-3 px-4 font-medium">Chi phí trọn gói</th>
                  <th className="py-3 px-4 font-medium">Chỗ đã nhận</th>
                  <th className="py-3 px-4 font-medium">Trạng thái</th>
                  <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D9C8]">
                {departures.map((dep) => (
                  <tr key={dep.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[#6E2220] tabular-nums">
                          {dep.departure_code}
                        </span>
                        <button
                          type="button"
                          title={dep.is_featured ? 'Đợt ưu tiên hiển thị' : 'Đặt làm đợt nổi bật'}
                          onClick={() => void handleToggleFeatured(dep)}
                          disabled={updatingId === dep.id}
                          className="text-[#B86B1A] hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              dep.is_featured ? 'fill-[#B86B1A]' : 'text-[#C9B8A3]'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#7A6A5F] mt-0.5">{dep.template_title}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top tabular-nums">
                      <p className="font-medium text-[#2A1E17]">{dep.solar_dates_label}</p>
                      <p className="text-xs text-[#7A6A5F] mt-0.5">{dep.date_lunar_label}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top tabular-nums">
                      <p className="font-semibold text-[#2A1E17]">{formatVnd(dep.price_vnd)}</p>
                      <p className="text-[11px] text-[#7A6A5F] mt-0.5">
                        Đ1: {(dep.deposit_1_vnd / 1_000_000).toFixed(0)}tr · Đ2:{' '}
                        {(dep.deposit_2_vnd / 1_000_000).toFixed(0)}tr
                      </p>
                    </td>
                    <td className="py-3.5 px-4 align-top tabular-nums">
                      <p className="font-semibold text-[#2A1E17]">
                        {dep.booked_seats} / {dep.max_seats}
                      </p>
                      <p className="text-[11px] text-[#166534] mt-0.5">
                        Còn {dep.remaining_seats} chỗ
                      </p>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <select
                        aria-label={`Trạng thái đợt ${dep.departure_code}`}
                        value={dep.status}
                        disabled={updatingId === dep.id}
                        onChange={(e) =>
                          void handleStatusChange(dep, e.target.value as DepartureStatus)
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded border border-[#D8CBB8] bg-white text-xs text-[#2A1E17]"
                      >
                        {(['open', 'waitlist', 'closed', 'completed'] as DepartureStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {STATUS_LABELS[st]}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right">
                      <button
                        type="button"
                        onClick={() => openCloneFromDeparture(dep)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded border border-[#E4D9C8] text-xs font-medium text-[#6E2220] hover:bg-[#F2EBE0] whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Nhân bản</span>
                      </button>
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
