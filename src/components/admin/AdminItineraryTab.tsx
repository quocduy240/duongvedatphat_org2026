import { useState, useEffect, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ItineraryDayEntity,
  ItineraryDayPhotoItem,
  ItineraryPillarItem,
  ItineraryPrepNoteItem,
} from '../../domain/entities';
import { PRESET_ITINERARY_GALLERY } from '../../domain/itineraryDefaults';
import {
  createAdminItineraryDay,
  deleteAdminItineraryDay,
  getAdminItineraryWorkspace,
  reorderAdminItineraryDays,
  saveAdminItineraryMeta,
  updateAdminItineraryDay,
  type AdminItineraryWorkspaceResponse,
} from '../../lib/adminApi';
import { formatVnd } from '../../lib/publicApi';

interface AdminItineraryTabProps {
  onDataMutated?: () => void;
}

type StudioSubTab = 'days' | 'meta';
type RegionFilter = 'all' | 'an-do' | 'nepal' | 'chuyen-bay';

interface DayFormState {
  day_number: number;
  day_label: string;
  date_label: string;
  weekday: string;
  region: 'an-do' | 'nepal' | 'chuyen-bay';
  location_tag: string;
  distance_or_route: string;
  highlight_site_code: string;
  title: string;
  summary: string;
  accommodation: string;
  meal_note: string;
  footnote: string;
  events: { time: string; activity: string }[];
  photos: ItineraryDayPhotoItem[];
}

interface MetaFormState {
  program_badge: string;
  title: string;
  subtitle: string;
  solar_dates_label: string;
  lunar_dates_label: string;
  gathering_note: string;
  route_summary: string;
  opening_vow: string;
  closing_vow: string;
  price_vnd: number;
  deposit_phase1_vnd: number;
  deposit_phase2_vnd: number;
  phase2_deadline_days_before: number;
  coordinator_name: string;
  coordinator_phone: string;
  inclusions: string[];
  pillars: ItineraryPillarItem[];
  prep_notes: ItineraryPrepNoteItem[];
}

const REGION_OPTIONS: { id: 'an-do' | 'nepal' | 'chuyen-bay'; label: string }[] = [
  { id: 'an-do', label: 'Ấn Độ' },
  { id: 'nepal', label: 'Nepal' },
  { id: 'chuyen-bay', label: 'Bay đi & về' },
];

const HOLY_SITE_OPTIONS: { code: string; label: string }[] = [
  { code: '', label: 'Không gắn Thánh tích riêng' },
  { code: 'bodh-gaya', label: 'Bồ Đề Đạo Tràng (Bodh Gaya)' },
  { code: 'sarnath', label: 'Vườn Lộc Uyển (Sarnath)' },
  { code: 'kushinagar', label: 'Câu Thi Na (Kushinagar)' },
  { code: 'lumbini', label: 'Lâm Tỳ Ni (Lumbini)' },
];

function buildDayFormFromEntity(
  day: ItineraryDayEntity,
  photos: ItineraryDayPhotoItem[]
): DayFormState {
  const region: 'an-do' | 'nepal' | 'chuyen-bay' =
    day.region === 'nepal' || day.region === 'chuyen-bay' ? day.region : 'an-do';
  return {
    day_number: day.day_number,
    day_label: day.day_label,
    date_label: day.date_label,
    weekday: day.weekday,
    region,
    location_tag: day.location_tag,
    distance_or_route: day.distance_or_route ?? '',
    highlight_site_code: day.highlight_site_code ?? '',
    title: day.title,
    summary: day.summary,
    accommodation: day.accommodation ?? '',
    meal_note: day.meal_note ?? '',
    footnote: day.footnote ?? '',
    events:
      day.events.length > 0
        ? day.events.map((e) => ({ time: e.time, activity: e.activity }))
        : [{ time: '06h00', activity: '' }],
    photos: photos.map((p) => ({ image_url: p.image_url, caption: p.caption })),
  };
}

function buildEmptyDayForm(nextDayNumber: number): DayFormState {
  return {
    day_number: nextDayNumber,
    day_label: `Ngày ${nextDayNumber}`,
    date_label: '',
    weekday: '',
    region: 'an-do',
    location_tag: 'ẤN ĐỘ',
    distance_or_route: '',
    highlight_site_code: '',
    title: '',
    summary: '',
    accommodation: '',
    meal_note: 'Cơm chay Việt Nam thanh tịnh do đoàn chuẩn bị',
    footnote: '',
    events: [
      { time: '06h00', activity: 'Ăn sáng và thời khóa tu tập.' },
      { time: '08h00', activity: 'Khởi hành chiêm bái theo lộ trình đoàn.' },
    ],
    photos: [],
  };
}

function buildMetaForm(ws: AdminItineraryWorkspaceResponse): MetaFormState {
  return {
    program_badge: ws.itinerary_meta.program_badge,
    title: ws.tour.title,
    subtitle: ws.tour.subtitle,
    solar_dates_label: ws.tour.solar_dates_label,
    lunar_dates_label: ws.tour.lunar_dates_label,
    gathering_note: ws.tour.gathering_note,
    route_summary: ws.itinerary_meta.route_summary,
    opening_vow: ws.itinerary_meta.opening_vow,
    closing_vow: ws.itinerary_meta.closing_vow,
    price_vnd: ws.tour.price_vnd,
    deposit_phase1_vnd: ws.tour.deposit_phase1_vnd,
    deposit_phase2_vnd: ws.tour.deposit_phase2_vnd,
    phase2_deadline_days_before: ws.tour.phase2_deadline_days_before,
    coordinator_name: ws.tour.coordinator_name,
    coordinator_phone: ws.tour.coordinator_phone,
    inclusions: [...ws.tour.inclusions],
    pillars: ws.itinerary_meta.pillars.map((p) => ({ ...p })),
    prep_notes: ws.itinerary_meta.prep_notes.map((n) => ({ ...n })),
  };
}

function getRegionBadgeText(region: string): string {
  if (region === 'nepal') return 'NEPAL';
  if (region === 'chuyen-bay') return 'BAY ĐI & VỀ';
  return 'ẤN ĐỘ';
}

export function AdminItineraryTab({ onDataMutated }: AdminItineraryTabProps) {
  const [workspace, setWorkspace] = useState<AdminItineraryWorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<StudioSubTab>('days');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');

  const [editingDayId, setEditingDayId] = useState<string | null>(null);
  const [creatingNewDay, setCreatingNewDay] = useState(false);
  const [dayForm, setDayForm] = useState<DayFormState | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [metaForm, setMetaForm] = useState<MetaFormState | null>(null);

  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminItineraryWorkspace();
      setWorkspace(data);
      setMetaForm(buildMetaForm(data));
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải dữ liệu lịch trình quản trị.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const notifySynced = (message: string) => {
    setFeedback({ type: 'success', text: message });
    onDataMutated?.();
  };

  const openCreateDay = () => {
    const days = workspace?.itinerary_days ?? [];
    const nextNum =
      days.length > 0 ? Math.max(...days.map((d) => d.day_number)) + 1 : 1;
    setEditingDayId(null);
    setCreatingNewDay(true);
    setConfirmDeleteId(null);
    setDayForm(buildEmptyDayForm(nextNum));
    setSubTab('days');
    setFeedback(null);
  };

  const openEditDay = (day: ItineraryDayEntity) => {
    const photos = workspace?.itinerary_meta.day_photos[day.id] ?? [];
    setCreatingNewDay(false);
    setEditingDayId(day.id);
    setConfirmDeleteId(null);
    setDayForm(buildDayFormFromEntity(day, photos));
    setFeedback(null);
  };

  const closeDayEditor = () => {
    setCreatingNewDay(false);
    setEditingDayId(null);
    setDayForm(null);
  };

  const handleSaveDay = async () => {
    if (!dayForm) return;
    if (!dayForm.day_label.trim() || !dayForm.title.trim()) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng nhập đầy đủ Nhãn ngày (VD: Ngày 1) và Tiêu đề chặng hành trình.',
      });
      return;
    }

    const cleanedEvents = dayForm.events
      .map((e) => ({ time: e.time.trim(), activity: e.activity.trim() }))
      .filter((e) => e.time.length > 0 || e.activity.length > 0);

    const cleanedPhotos = dayForm.photos
      .map((p) => ({ image_url: p.image_url.trim(), caption: p.caption.trim() }))
      .filter((p) => p.image_url.length > 0);

    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        day_number: dayForm.day_number,
        day_label: dayForm.day_label.trim(),
        date_label: dayForm.date_label.trim(),
        weekday: dayForm.weekday.trim(),
        region: dayForm.region,
        location_tag: dayForm.location_tag.trim() || getRegionBadgeText(dayForm.region),
        distance_or_route: dayForm.distance_or_route.trim() || null,
        highlight_site_code: dayForm.highlight_site_code.trim() || null,
        title: dayForm.title.trim(),
        summary: dayForm.summary.trim(),
        accommodation: dayForm.accommodation.trim() || null,
        meal_note: dayForm.meal_note.trim() || null,
        footnote: dayForm.footnote.trim() || null,
        events: cleanedEvents,
        photos: cleanedPhotos,
      };

      if (creatingNewDay) {
        await createAdminItineraryDay(payload);
        notifySynced('Đã thêm khối ngày hành trình mới và đồng bộ lên trang công khai & bản PDF.');
      } else if (editingDayId) {
        await updateAdminItineraryDay(editingDayId, payload);
        notifySynced('Đã cập nhật khối lịch trình và đồng bộ tức thì lên trang công khai & bản PDF.');
      }

      closeDayEditor();
      await loadWorkspace();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu khối ngày hành trình.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateDay = async (day: ItineraryDayEntity) => {
    if (!workspace) return;
    setSaving(true);
    setFeedback(null);
    try {
      const nextNum =
        workspace.itinerary_days.length > 0
          ? Math.max(...workspace.itinerary_days.map((d) => d.day_number)) + 1
          : 1;
      const existingPhotos = workspace.itinerary_meta.day_photos[day.id] ?? [];
      await createAdminItineraryDay({
        day_number: nextNum,
        day_label: `${day.day_label} (Bản sao)`,
        date_label: day.date_label,
        weekday: day.weekday,
        region: day.region,
        location_tag: day.location_tag,
        distance_or_route: day.distance_or_route,
        highlight_site_code: day.highlight_site_code,
        title: day.title,
        summary: day.summary,
        accommodation: day.accommodation,
        meal_note: day.meal_note,
        footnote: day.footnote,
        events: day.events,
        photos: existingPhotos,
      });
      await loadWorkspace();
      notifySynced(`Đã nhân bản khối "${day.day_label}" thành công.`);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể nhân bản khối lịch trình.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDay = async (dayId: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await deleteAdminItineraryDay(dayId);
      setConfirmDeleteId(null);
      if (editingDayId === dayId) {
        closeDayEditor();
      }
      await loadWorkspace();
      notifySynced('Đã xóa khối lịch trình và tự động đồng bộ lại trang công khai & bản PDF.');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xóa khối lịch trình.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleMoveDay = async (dayId: string, direction: 'up' | 'down') => {
    if (!workspace) return;
    const allDays = [...workspace.itinerary_days];
    const index = allDays.findIndex((d) => d.id === dayId);
    if (index < 0) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= allDays.length) return;

    const swapped = [...allDays];
    const [moved] = swapped.splice(index, 1);
    swapped.splice(targetIndex, 0, moved);

    setReordering(true);
    setFeedback(null);
    try {
      await reorderAdminItineraryDays(swapped.map((d) => d.id));
      await loadWorkspace();
      notifySynced('Đã cập nhật thứ tự các ngày hành trình trên web và bản PDF.');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể sắp xếp lại thứ tự ngày.',
      });
    } finally {
      setReordering(false);
    }
  };

  const handleSaveMeta = async () => {
    if (!metaForm) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveAdminItineraryMeta({
        program_badge: metaForm.program_badge.trim(),
        title: metaForm.title.trim(),
        subtitle: metaForm.subtitle.trim(),
        solar_dates_label: metaForm.solar_dates_label.trim(),
        lunar_dates_label: metaForm.lunar_dates_label.trim(),
        gathering_note: metaForm.gathering_note.trim(),
        route_summary: metaForm.route_summary.trim(),
        opening_vow: metaForm.opening_vow.trim(),
        closing_vow: metaForm.closing_vow.trim(),
        price_vnd: Number(metaForm.price_vnd) || 0,
        deposit_phase1_vnd: Number(metaForm.deposit_phase1_vnd) || 0,
        deposit_phase2_vnd: Number(metaForm.deposit_phase2_vnd) || 0,
        phase2_deadline_days_before: Number(metaForm.phase2_deadline_days_before) || 15,
        coordinator_name: metaForm.coordinator_name.trim(),
        coordinator_phone: metaForm.coordinator_phone.trim(),
        inclusions: metaForm.inclusions.map((s) => s.trim()).filter(Boolean),
        pillars: metaForm.pillars
          .map((p) => ({
            value: p.value.trim(),
            title: p.title.trim(),
            detail: p.detail.trim(),
          }))
          .filter((p) => p.value.length > 0),
        prep_notes: metaForm.prep_notes
          .map((n) => ({
            title: n.title.trim(),
            detail: n.detail.trim(),
          }))
          .filter((n) => n.title.length > 0 || n.detail.length > 0),
      });
      await loadWorkspace();
      notifySynced(
        'Đã lưu khung Đầu trang, Lộ trình, Chi phí & Lưu ý — đồng bộ tức thì lên trang chủ và bản PDF.'
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu cấu hình tổng thể lịch trình.',
      });
    } finally {
      setSaving(false);
    }
  };

  // Helpers for nested event & photo blocks inside DayForm
  const updateEventRow = (idx: number, field: 'time' | 'activity', value: string) => {
    setDayForm((prev) => {
      if (!prev) return prev;
      const next = prev.events.map((row, i) => (i === idx ? { ...row, [field]: value } : row));
      return { ...prev, events: next };
    });
  };

  const addEventRow = () => {
    setDayForm((prev) =>
      prev ? { ...prev, events: [...prev.events, { time: '', activity: '' }] } : prev
    );
  };

  const removeEventRow = (idx: number) => {
    setDayForm((prev) => {
      if (!prev) return prev;
      const next = prev.events.filter((_, i) => i !== idx);
      return { ...prev, events: next.length > 0 ? next : [{ time: '', activity: '' }] };
    });
  };

  const moveEventRow = (idx: number, dir: 'up' | 'down') => {
    setDayForm((prev) => {
      if (!prev) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.events.length) return prev;
      const copy = [...prev.events];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, events: copy };
    });
  };

  const addPhotoSlot = (preset?: ItineraryDayPhotoItem) => {
    setDayForm((prev) => {
      if (!prev || prev.photos.length >= 2) return prev;
      return {
        ...prev,
        photos: [
          ...prev.photos,
          preset ? { ...preset } : { image_url: '', caption: '' },
        ],
      };
    });
  };

  const updatePhotoSlot = (idx: number, field: 'image_url' | 'caption', value: string) => {
    setDayForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        photos: prev.photos.map((p, i) => (i === idx ? { ...p, [field]: value } : p)),
      };
    });
  };

  const removePhotoSlot = (idx: number) => {
    setDayForm((prev) => {
      if (!prev) return prev;
      return { ...prev, photos: prev.photos.filter((_, i) => i !== idx) };
    });
  };

  if (loading && !workspace) {
    return (
      <div className="bg-white rounded-lg border border-[#E4D9C8] p-10 flex items-center justify-center gap-2.5 text-sm text-[#57473D]">
        <Loader2 className="w-5 h-5 animate-spin text-[#6E2220]" />
        <span>Đang tải xưởng thiết kế Lịch Trình &amp; PDF...</span>
      </div>
    );
  }

  const days = workspace?.itinerary_days ?? [];
  const filteredDays = days.filter((d) =>
    regionFilter === 'all' ? true : d.region === regionFilter
  );

  const renderDayEditorBlock = () => {
    if (!dayForm) return null;
    return (
      <div className="bg-[#FAF7F2] rounded-lg border-2 border-[#6E2220] p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4D9C8]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#965310]">
              {creatingNewDay ? 'Tạo khối ngày hành trình mới' : `Chỉnh sửa khối · ${dayForm.day_label}`}
            </p>
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#2A1E17]">
              {dayForm.title || 'Nhập tiêu đề chặng hành trình'}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeDayEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E4D9C8] bg-white text-xs font-medium text-[#57473D] hover:text-[#2A1E17]"
          >
            <X className="w-3.5 h-3.5" />
            <span>Đóng</span>
          </button>
        </div>

        {/* Block A: Day Header & Badges */}
        <div className="bg-white rounded-md border border-[#E4D9C8] p-4 space-y-4">
          <p className="text-xs font-semibold text-[#6E2220] uppercase tracking-wide">
            1. Thẻ ngày, lộ trình &amp; phân nhóm
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Nhãn ngày (hiện trên ô đỏ) *
              </label>
              <input
                type="text"
                value={dayForm.day_label}
                onChange={(e) => setDayForm({ ...dayForm, day_label: e.target.value })}
                placeholder="VD: Ngày 1 hoặc Tối 19/10"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Ngày dương lịch
              </label>
              <input
                type="text"
                value={dayForm.date_label}
                onChange={(e) => setDayForm({ ...dayForm, date_label: e.target.value })}
                placeholder="VD: 20/10"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">Thứ trong tuần</label>
              <input
                type="text"
                value={dayForm.weekday}
                onChange={(e) => setDayForm({ ...dayForm, weekday: e.target.value })}
                placeholder="VD: Thứ 3 hoặc (T3)"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Khu vực (bộ lọc trang chủ)
              </label>
              <select
                value={dayForm.region}
                onChange={(e) =>
                  setDayForm({
                    ...dayForm,
                    region: e.target.value as 'an-do' | 'nepal' | 'chuyen-bay',
                  })
                }
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              >
                {REGION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Nhãn địa danh (góc phải thẻ PDF)
              </label>
              <input
                type="text"
                value={dayForm.location_tag}
                onChange={(e) => setDayForm({ ...dayForm, location_tag: e.target.value })}
                placeholder="VD: ẤN ĐỘ · NEPAL · KHỞI HÀNH"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Cự ly / Chặng bay (nhãn vàng)
              </label>
              <input
                type="text"
                value={dayForm.distance_or_route}
                onChange={(e) => setDayForm({ ...dayForm, distance_or_route: e.target.value })}
                placeholder="VD: 178KM • 5H hoặc SGN → CCU → GAY"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Liên kết Tứ Động Tâm
              </label>
              <select
                value={dayForm.highlight_site_code}
                onChange={(e) => setDayForm({ ...dayForm, highlight_site_code: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              >
                {HOLY_SITE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Tiêu đề chặng hành trình *
              </label>
              <input
                type="text"
                value={dayForm.title}
                onChange={(e) => setDayForm({ ...dayForm, title: e.target.value })}
                placeholder="VD: Bodh Gaya • Khổ Hạnh Lâm & Đại Tháp Mahabodhi"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm font-medium text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Tóm tắt ngắn (hiển thị trên giao diện mở rộng trang chủ)
              </label>
              <textarea
                rows={2}
                value={dayForm.summary}
                onChange={(e) => setDayForm({ ...dayForm, summary: e.target.value })}
                placeholder="Tóm tắt tinh thần chính của ngày hành hương..."
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
              />
            </div>
          </div>
        </div>

        {/* Block B: Timeline Events */}
        <div className="bg-white rounded-md border border-[#E4D9C8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#6E2220] uppercase tracking-wide">
                2. Các khối mốc giờ trong ngày ({dayForm.events.length} mốc)
              </p>
              <p className="text-xs text-[#7A6A5F]">
                Từng mốc giờ sẽ hiển thị đồng nhất theo từng dòng trên trang Lịch Trình và bản PDF.
              </p>
            </div>
            <button
              type="button"
              onClick={addEventRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F2EBE0] border border-[#DFB262] text-xs font-semibold text-[#6E2220] hover:bg-[#EBDCC5]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm mốc giờ</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {dayForm.events.map((ev, idx) => (
              <div
                key={`ev-${idx}`}
                className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2 p-2.5 rounded-md bg-[#FAF7F2] border border-[#E4D9C8]"
              >
                <input
                  type="text"
                  value={ev.time}
                  onChange={(e) => updateEventRow(idx, 'time', e.target.value)}
                  placeholder="06h00"
                  aria-label="Khung giờ"
                  className="sm:w-28 shrink-0 px-2.5 py-2 rounded border border-[#D8CBB8] bg-white text-sm font-semibold text-[#965310] tabular-nums focus:outline-none focus:border-[#6E2220]"
                />
                <textarea
                  rows={2}
                  value={ev.activity}
                  onChange={(e) => updateEventRow(idx, 'activity', e.target.value)}
                  placeholder="Mô tả chi tiết hoạt động chiêm bái, di chuyển, dùng cơm chay..."
                  aria-label="Hoạt động"
                  className="flex-1 px-2.5 py-2 rounded border border-[#D8CBB8] bg-white text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
                />
                <div className="flex sm:flex-col items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveEventRow(idx, 'up')}
                    title="Đưa lên"
                    className="w-7 h-7 rounded border border-[#E4D9C8] bg-white flex items-center justify-center text-[#57473D] hover:text-[#2A1E17] disabled:opacity-35"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === dayForm.events.length - 1}
                    onClick={() => moveEventRow(idx, 'down')}
                    title="Đưa xuống"
                    className="w-7 h-7 rounded border border-[#E4D9C8] bg-white flex items-center justify-center text-[#57473D] hover:text-[#2A1E17] disabled:opacity-35"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEventRow(idx)}
                    title="Xóa mốc giờ"
                    className="w-7 h-7 rounded border border-[#E4D9C8] bg-white flex items-center justify-center text-[#6E2220] hover:bg-[#6E2220]/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Block C: Optional Right-Hand Photos for PDF Infographic */}
        <div className="bg-white rounded-md border border-[#E4D9C8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#6E2220] uppercase tracking-wide">
                3. Ảnh minh họa bên phải thẻ PDF (tối đa 2 ảnh)
              </p>
              <p className="text-xs text-[#7A6A5F]">
                Tạo bố cục infographic trực quan giống mẫu PDF. Có thể chọn nhanh từ thư viện ảnh
                Thánh tích hoặc nhập URL ảnh hợp lệ (`https://...` hoặc `/api/v1/public/media/...`).
              </p>
            </div>
            {dayForm.photos.length < 2 && (
              <button
                type="button"
                onClick={() => addPhotoSlot()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-xs font-medium text-[#2A1E17] hover:bg-[#F2EBE0]"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#965310]" />
                <span>Thêm ô ảnh</span>
              </button>
            )}
          </div>

          {dayForm.photos.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dayForm.photos.map((photo, idx) => (
                <div
                  key={`photo-${idx}`}
                  className="p-3 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#57473D]">Ảnh #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removePhotoSlot(idx)}
                      className="text-xs text-[#6E2220] hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Gỡ ảnh</span>
                    </button>
                  </div>
                  {photo.image_url && (
                    <div className="h-28 rounded overflow-hidden border border-[#E4D9C8] bg-[#F2EBE0]">
                      <img
                        src={photo.image_url}
                        alt={photo.caption || 'Xem trước ảnh ngày hành trình'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    value={photo.image_url}
                    onChange={(e) => updatePhotoSlot(idx, 'image_url', e.target.value)}
                    placeholder="URL ảnh (/api/v1/public/media/images/... hoặc https://...)"
                    className="w-full px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-white text-xs text-[#2A1E17]"
                  />
                  <input
                    type="text"
                    value={photo.caption}
                    onChange={(e) => updatePhotoSlot(idx, 'caption', e.target.value)}
                    placeholder="Chú thích ảnh dưới khung hình (VD: Đại Tượng Phật tại Bodh Gaya)"
                    className="w-full px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-white text-xs text-[#2A1E17]"
                  />
                </div>
              ))}
            </div>
          )}

          {dayForm.photos.length < 2 && (
            <div className="pt-2 border-t border-[#E4D9C8]/70">
              <p className="text-[11px] font-medium text-[#7A6A5F] mb-2">
                Chọn nhanh từ thư viện ảnh Thánh tích sẵn có:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_ITINERARY_GALLERY.map((preset) => (
                  <button
                    key={preset.image_url}
                    type="button"
                    onClick={() => addPhotoSlot(preset)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-[11px] text-[#57473D] hover:border-[#6E2220] hover:text-[#6E2220]"
                  >
                    <Plus className="w-3 h-3" />
                    <span className="truncate max-w-[200px]">{preset.caption}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Block D: Logistics & Footnote */}
        <div className="bg-white rounded-md border border-[#E4D9C8] p-4 space-y-3">
          <p className="text-xs font-semibold text-[#6E2220] uppercase tracking-wide">
            4. Lưu trú, ẩm thực chay &amp; ghi chú chân thẻ
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Nơi nghỉ (Chùa / Khách sạn)
              </label>
              <input
                type="text"
                value={dayForm.accommodation}
                onChange={(e) => setDayForm({ ...dayForm, accommodation: e.target.value })}
                placeholder="VD: Nghỉ đêm tại chùa Đài Loan (Bodh Gaya)"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Ghi chú ẩm thực chay
              </label>
              <input
                type="text"
                value={dayForm.meal_note}
                onChange={(e) => setDayForm({ ...dayForm, meal_note: e.target.value })}
                placeholder="VD: Đoàn tự nấu đồ chay Việt Nam thanh tịnh"
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57473D] mb-1">
              Thanh lưu ý nổi bật chân thẻ (VD: Quy định hộ chiếu, hành lý bay)
            </label>
            <input
              type="text"
              value={dayForm.footnote}
              onChange={(e) => setDayForm({ ...dayForm, footnote: e.target.value })}
              placeholder="VD: Hộ chiếu gốc còn hạn ít nhất 6 tháng • Ký gửi 30kg & xách tay 7kg..."
              className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] bg-white text-sm text-[#2A1E17]"
            />
          </div>
        </div>

        {/* Save / Cancel Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={closeDayEditor}
            className="px-4 py-2.5 min-h-[42px] rounded-md border border-[#E4D9C8] bg-white text-sm font-medium text-[#57473D] hover:text-[#2A1E17]"
          >
            Hủy thay đổi
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveDay()}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{creatingNewDay ? 'Tạo khối ngày & Đồng bộ' : 'Lưu khối ngày & Đồng bộ'}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Studio Header Bar */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
              Quản lý Lịch Trình &amp; Bản In PDF
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#166534]/10 text-[#166534] text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đồng bộ trực tiếp Web + PDF</span>
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#57473D]">
            Mọi thay đổi từng khối ngày, mốc giờ, ảnh minh họa, lộ trình hoặc chi phí tại đây sẽ tự
            động cập nhật ngay lên trang công khai <strong>Lịch Trình</strong> và trang{' '}
            <strong>Tải Lịch Trình PDF</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="/lich-trinh-pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#DFB262] bg-[#FAF7F2] text-xs sm:text-sm font-semibold text-[#6E2220] hover:bg-[#F2EBE0] whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>Xem &amp; Tải bản PDF trực tiếp</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-75" />
          </a>

          <button
            type="button"
            onClick={openCreateDay}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs sm:text-sm font-medium hover:bg-[#551917] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm khối ngày mới</span>
          </button>

          <button
            type="button"
            onClick={() => void loadWorkspace()}
            title="Tải lại dữ liệu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E4D9C8] bg-white text-[#57473D] hover:bg-[#FAF7F2]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`p-3.5 rounded-lg border text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-[#166534]/8 border-[#166534]/30 text-[#166534]'
              : 'bg-[#6E2220]/8 border-[#6E2220]/30 text-[#6E2220]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline shrink-0"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EBE0] border border-[#E4D9C8]">
          <button
            type="button"
            onClick={() => setSubTab('days')}
            className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'days'
                ? 'bg-white text-[#6E2220] shadow-xs'
                : 'text-[#57473D] hover:text-[#2A1E17]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Các khối ngày hành trình ({days.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('meta')}
            className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'meta'
                ? 'bg-white text-[#6E2220] shadow-xs'
                : 'text-[#57473D] hover:text-[#2A1E17]'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>Đầu trang, Lộ trình, Chi phí &amp; Lưu ý PDF</span>
          </button>
        </div>

        {subTab === 'days' && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: `Tất cả (${days.length})` },
                { id: 'an-do', label: 'Ấn Độ' },
                { id: 'nepal', label: 'Nepal' },
                { id: 'chuyen-bay', label: 'Bay đi & về' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRegionFilter(f.id)}
                className={`px-3 py-1.5 rounded-md border font-medium transition-colors ${
                  regionFilter === f.id
                    ? 'border-[#6E2220] bg-[#6E2220] text-white'
                    : 'border-[#E4D9C8] bg-white text-[#57473D] hover:bg-[#FAF7F2]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* MODE 1: VISUAL DAY BLOCKS STUDIO */}
      {subTab === 'days' && (
        <div className="space-y-4">
          {/* Route Bar Preview Strip (matching reference PDF) */}
          {workspace && (
            <div className="rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2 text-xs sm:text-sm text-[#57473D] min-w-0">
                <MapPin className="w-4 h-4 text-[#6E2220] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <span className="font-semibold text-[#6E2220] mr-1.5">LỘ TRÌNH:</span>
                  <span>{workspace.itinerary_meta.route_summary}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('meta')}
                className="text-xs font-medium text-[#6E2220] hover:underline shrink-0"
              >
                Sửa lộ trình &amp; đầu trang →
              </button>
            </div>
          )}

          {/* Create New Day Form (top) */}
          {creatingNewDay && renderDayEditorBlock()}

          {/* Visual Day Cards */}
          {filteredDays.length === 0 ? (
            <div className="bg-white rounded-lg border border-[#E4D9C8] p-8 text-center text-sm text-[#7A6A5F]">
              Chưa có khối ngày nào trong nhóm lọc này.
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredDays.map((day) => {
                const globalIndex = days.findIndex((d) => d.id === day.id);
                const dayPhotos = workspace?.itinerary_meta.day_photos[day.id] ?? [];
                const isEditingThis = !creatingNewDay && editingDayId === day.id;

                if (isEditingThis) {
                  return <div key={day.id}>{renderDayEditorBlock()}</div>;
                }

                return (
                  <article
                    key={day.id}
                    className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden hover:border-[#C9963B] transition-colors"
                  >
                    <div className="flex flex-col md:flex-row">
                      {/* Left Maroon Day Badge (mirroring the reference PDF) */}
                      <div className="md:w-32 shrink-0 bg-[#6E2220] text-[#FAF7F2] px-4 py-3.5 flex md:flex-col items-center md:justify-center justify-between gap-1 text-center">
                        <span className="font-serif text-xl font-semibold leading-tight">
                          {day.day_label}
                        </span>
                        <span className="text-xs text-[#DFB262] tabular-nums">
                          {[day.date_label, day.weekday].filter(Boolean).join(' · ')}
                        </span>
                      </div>

                      {/* Center Content Block */}
                      <div className="flex-1 p-4 sm:p-5 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                              {day.distance_or_route && (
                                <span className="px-2 py-0.5 rounded bg-[#DFB262]/25 text-[#7A4B0F] text-[11px] font-semibold tabular-nums">
                                  {day.distance_or_route}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-[#57473D] text-[11px] font-semibold">
                                {day.location_tag || getRegionBadgeText(day.region)}
                              </span>
                            </div>
                            <h3 className="font-serif text-xl font-semibold text-[#2A1E17] leading-snug">
                              {day.title}
                            </h3>
                          </div>

                          {/* Visual Block Action Controls */}
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {regionFilter === 'all' && (
                              <>
                                <button
                                  type="button"
                                  disabled={reordering || globalIndex <= 0}
                                  onClick={() => void handleMoveDay(day.id, 'up')}
                                  title="Đưa khối ngày lên trên"
                                  className="w-8 h-8 rounded border border-[#E4D9C8] bg-[#FAF7F2] flex items-center justify-center text-[#57473D] hover:text-[#2A1E17] disabled:opacity-35"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={reordering || globalIndex >= days.length - 1}
                                  onClick={() => void handleMoveDay(day.id, 'down')}
                                  title="Đưa khối ngày xuống dưới"
                                  className="w-8 h-8 rounded border border-[#E4D9C8] bg-[#FAF7F2] flex items-center justify-center text-[#57473D] hover:text-[#2A1E17] disabled:opacity-35"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleDuplicateDay(day)}
                              title="Nhân bản khối ngày này"
                              className="inline-flex items-center gap-1 px-2.5 h-8 rounded border border-[#E4D9C8] bg-white text-xs font-medium text-[#57473D] hover:bg-[#FAF7F2]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Nhân bản</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDay(day)}
                              className="inline-flex items-center gap-1 px-3 h-8 rounded bg-[#6E2220] text-white text-xs font-medium hover:bg-[#551917]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Sửa khối</span>
                            </button>

                            {confirmDeleteId === day.id ? (
                              <div className="inline-flex items-center gap-1 bg-[#6E2220]/10 px-2 py-1 rounded border border-[#6E2220]/30">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleDeleteDay(day.id)}
                                  className="text-xs font-semibold text-[#6E2220] hover:underline"
                                >
                                  Xác nhận xóa
                                </button>
                                <span className="text-[#7A6A5F]">·</span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-xs text-[#57473D] hover:underline"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(day.id)}
                                title="Xóa khối ngày"
                                className="w-8 h-8 rounded border border-[#E4D9C8] bg-white flex items-center justify-center text-[#6E2220] hover:bg-[#6E2220]/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Body: Events left + Optional PDF Photos right */}
                        <div className="mt-3 flex flex-col lg:flex-row gap-4">
                          <ol className="flex-1 space-y-1.5 text-xs sm:text-sm">
                            {day.events.map((ev, idx) => (
                              <li
                                key={`${day.id}-ev-${idx}`}
                                className="grid grid-cols-[4rem_1fr] gap-2 items-baseline"
                              >
                                <span className="font-semibold text-[#965310] tabular-nums">
                                  {ev.time}
                                </span>
                                <span className="text-[#2A1E17] leading-relaxed">
                                  {ev.activity}
                                </span>
                              </li>
                            ))}
                          </ol>

                          {dayPhotos.length > 0 && (
                            <div className="lg:w-64 shrink-0 flex gap-2">
                              {dayPhotos.map((ph, idx) => (
                                <figure key={`${day.id}-ph-${idx}`} className="flex-1 min-w-0">
                                  <div className="h-20 rounded overflow-hidden border border-[#E4D9C8] bg-[#F2EBE0]">
                                    <img
                                      src={ph.image_url}
                                      alt={ph.caption}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  {ph.caption && (
                                    <figcaption className="mt-1 text-[10px] text-[#7A6A5F] leading-tight line-clamp-2">
                                      {ph.caption}
                                    </figcaption>
                                  )}
                                </figure>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Bottom Logistics / Footnote Preview */}
                        {(day.footnote || day.accommodation || day.meal_note) && (
                          <div className="mt-3 pt-2.5 border-t border-[#E4D9C8]/80 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#57473D]">
                            {day.accommodation && (
                              <span>
                                <strong className="text-[#2A1E17]">Nghỉ:</strong>{' '}
                                {day.accommodation}
                              </span>
                            )}
                            {day.meal_note && (
                              <span>
                                <strong className="text-[#2A1E17]">Ẩm thực:</strong>{' '}
                                {day.meal_note}
                              </span>
                            )}
                            {day.footnote && (
                              <span className="text-[#6E2220]">{day.footnote}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Bottom Quick Add Block Button */}
          {!creatingNewDay && (
            <button
              type="button"
              onClick={openCreateDay}
              className="w-full py-4 rounded-lg border-2 border-dashed border-[#D8CBB8] bg-[#FAF7F2]/70 hover:border-[#6E2220] hover:bg-[#FAF7F2] text-sm font-medium text-[#6E2220] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm khối ngày hành trình mới vào cuối lịch trình</span>
            </button>
          )}
        </div>
      )}

      {/* MODE 2: HEADER, ROUTE, PILLARS, COST & PREP NOTES BLOCKS */}
      {subTab === 'meta' && metaForm && (
        <div className="space-y-5">
          {/* Section 1: Header & Route */}
          <section className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#965310]">
                Khối 1 · Đầu trang PDF &amp; Giới thiệu tổng quan
              </p>
              <h2 className="font-serif text-xl font-semibold text-[#2A1E17]">
                Tiêu đề chương trình, mốc thời gian &amp; lời nguyện mở đầu
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Dòng nhãn trên cùng (VD: ĐẦU XUÂN ĐINH MÙI 2027 · 12 NGÀY HÀNH HƯƠNG)
                </label>
                <input
                  type="text"
                  value={metaForm.program_badge}
                  onChange={(e) => setMetaForm({ ...metaForm, program_badge: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Tiêu đề lớn hành trình
                </label>
                <input
                  type="text"
                  value={metaForm.title}
                  onChange={(e) => setMetaForm({ ...metaForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm font-semibold text-[#2A1E17]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Phụ đề (VD: Ấn Độ – Nepal · Chiêm Bái Tứ Động Tâm)
                </label>
                <input
                  type="text"
                  value={metaForm.subtitle}
                  onChange={(e) => setMetaForm({ ...metaForm, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Thời gian Dương lịch
                </label>
                <input
                  type="text"
                  value={metaForm.solar_dates_label}
                  onChange={(e) => setMetaForm({ ...metaForm, solar_dates_label: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Thời gian Âm lịch
                </label>
                <input
                  type="text"
                  value={metaForm.lunar_dates_label}
                  onChange={(e) => setMetaForm({ ...metaForm, lunar_dates_label: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Ghi chú tập trung sân bay
                </label>
                <input
                  type="text"
                  value={metaForm.gathering_note}
                  onChange={(e) => setMetaForm({ ...metaForm, gathering_note: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Thanh tóm tắt Lộ Trình (hiển thị ngay trên danh sách các ngày)
                </label>
                <input
                  type="text"
                  value={metaForm.route_summary}
                  onChange={(e) => setMetaForm({ ...metaForm, route_summary: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Câu nguyện mở đầu (đầu trang chủ &amp; đầu bản PDF)
                </label>
                <textarea
                  rows={2}
                  value={metaForm.opening_vow}
                  onChange={(e) => setMetaForm({ ...metaForm, opening_vow: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
                />
              </div>
            </div>
          </section>

          {/* Section 2: 4 Highlight Pillars */}
          <section className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#965310]">
                  Khối 2 · 4 Thẻ điểm nhấn nổi bật (trang chủ &amp; bản PDF)
                </p>
                <h2 className="font-serif text-xl font-semibold text-[#2A1E17]">
                  Các cột trụ tóm tắt chuyến hành hương
                </h2>
              </div>
              {metaForm.pillars.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    setMetaForm({
                      ...metaForm,
                      pillars: [...metaForm.pillars, { value: '', title: '', detail: '' }],
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-xs font-medium text-[#6E2220]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm thẻ</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {metaForm.pillars.map((pillar, idx) => (
                <div
                  key={`pillar-${idx}`}
                  className="p-3.5 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#965310]">Thẻ #{idx + 1}</span>
                    {metaForm.pillars.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setMetaForm({
                            ...metaForm,
                            pillars: metaForm.pillars.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs text-[#6E2220] hover:underline"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={pillar.value}
                      onChange={(e) =>
                        setMetaForm({
                          ...metaForm,
                          pillars: metaForm.pillars.map((p, i) =>
                            i === idx ? { ...p, value: e.target.value } : p
                          ),
                        })
                      }
                      placeholder="VD: 12 Ngày"
                      className="px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-white text-sm font-semibold text-[#6E2220]"
                    />
                    <input
                      type="text"
                      value={pillar.title}
                      onChange={(e) =>
                        setMetaForm({
                          ...metaForm,
                          pillars: metaForm.pillars.map((p, i) =>
                            i === idx ? { ...p, title: e.target.value } : p
                          ),
                        })
                      }
                      placeholder="Nhãn phụ trang chủ"
                      className="px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-white text-xs text-[#2A1E17]"
                    />
                  </div>
                  <input
                    type="text"
                    value={pillar.detail}
                    onChange={(e) =>
                      setMetaForm({
                        ...metaForm,
                        pillars: metaForm.pillars.map((p, i) =>
                          i === idx ? { ...p, detail: e.target.value } : p
                        ),
                      })
                    }
                    placeholder="Mô tả ngắn gọn..."
                    className="w-full px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-white text-xs text-[#57473D]"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Cost, Payment Phases & Inclusions */}
          <section className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#965310]">
                Khối 3 · Chi phí trọn gói, các đợt đóng &amp; Đầu mối liên hệ
              </p>
              <h2 className="font-serif text-xl font-semibold text-[#2A1E17]">
                Đồng bộ bảng giá &amp; hạng mục bao gồm
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Chi phí trọn gói (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={metaForm.price_vnd}
                  onChange={(e) =>
                    setMetaForm({ ...metaForm, price_vnd: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm font-semibold text-[#6E2220] tabular-nums"
                />
                <p className="mt-1 text-[11px] text-[#7A6A5F]">{formatVnd(metaForm.price_vnd)}</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Đợt 1 · Đặt cọc (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={metaForm.deposit_phase1_vnd}
                  onChange={(e) =>
                    setMetaForm({ ...metaForm, deposit_phase1_vnd: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Đợt 2 · Hoàn tất (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={metaForm.deposit_phase2_vnd}
                  onChange={(e) =>
                    setMetaForm({ ...metaForm, deposit_phase2_vnd: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Hạn Đợt 2 (trước khởi hành ... ngày)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={metaForm.phase2_deadline_days_before}
                  onChange={(e) =>
                    setMetaForm({
                      ...metaForm,
                      phase2_deadline_days_before: Number(e.target.value) || 15,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Người phụ trách / Chỉ dẫn đăng ký
                </label>
                <input
                  type="text"
                  value={metaForm.coordinator_name}
                  onChange={(e) => setMetaForm({ ...metaForm, coordinator_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57473D] mb-1">
                  Số điện thoại · Zalo hỗ trợ
                </label>
                <input
                  type="text"
                  value={metaForm.coordinator_phone}
                  onChange={(e) => setMetaForm({ ...metaForm, coordinator_phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Inclusions Block List */}
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#57473D]">
                  Hạng mục đã bao gồm ({metaForm.inclusions.length} mục)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setMetaForm({ ...metaForm, inclusions: [...metaForm.inclusions, ''] })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-xs font-medium text-[#6E2220]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm hạng mục</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {metaForm.inclusions.map((inc, idx) => (
                  <div key={`inc-${idx}`} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inc}
                      onChange={(e) =>
                        setMetaForm({
                          ...metaForm,
                          inclusions: metaForm.inclusions.map((item, i) =>
                            i === idx ? e.target.value : item
                          ),
                        })
                      }
                      placeholder="VD: Vé máy bay quốc tế & nội địa"
                      className="flex-1 px-3 py-1.5 rounded border border-[#D8CBB8] text-sm text-[#2A1E17]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMetaForm({
                          ...metaForm,
                          inclusions: metaForm.inclusions.filter((_, i) => i !== idx),
                        })
                      }
                      title="Xóa hạng mục"
                      className="w-8 h-8 rounded border border-[#E4D9C8] flex items-center justify-center text-[#6E2220] hover:bg-[#6E2220]/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Section 4: Important Prep Notes & Closing Vow */}
          <section className="bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#965310]">
                  Khối 4 · Lưu Ý &amp; Chuẩn Bị Quan Trọng + Lời nguyện kết
                </p>
                <h2 className="font-serif text-xl font-semibold text-[#2A1E17]">
                  Hiển thị ở khung chân trang PDF và mục Chuẩn Bị
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMetaForm({
                    ...metaForm,
                    prep_notes: [...metaForm.prep_notes, { title: '', detail: '' }],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-xs font-medium text-[#6E2220]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm mục lưu ý</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {metaForm.prep_notes.map((note, idx) => (
                <div
                  key={`prep-${idx}`}
                  className="p-3 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-start"
                >
                  <span className="w-6 h-6 rounded-full bg-[#6E2220] text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-1">
                    {idx + 1}
                  </span>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={note.title}
                      onChange={(e) =>
                        setMetaForm({
                          ...metaForm,
                          prep_notes: metaForm.prep_notes.map((n, i) =>
                            i === idx ? { ...n, title: e.target.value } : n
                          ),
                        })
                      }
                      placeholder="Tiêu đề ngắn (VD: Hộ chiếu & ảnh)"
                      className="px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-white text-sm font-medium text-[#2A1E17]"
                    />
                    <input
                      type="text"
                      value={note.detail}
                      onChange={(e) =>
                        setMetaForm({
                          ...metaForm,
                          prep_notes: metaForm.prep_notes.map((n, i) =>
                            i === idx ? { ...n, detail: e.target.value } : n
                          ),
                        })
                      }
                      placeholder="Nội dung chi tiết hướng dẫn đồng đạo..."
                      className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-white text-sm text-[#57473D]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMetaForm({
                        ...metaForm,
                        prep_notes: metaForm.prep_notes.filter((_, i) => i !== idx),
                      })
                    }
                    title="Xóa lưu ý"
                    className="w-8 h-8 rounded border border-[#E4D9C8] bg-white flex items-center justify-center text-[#6E2220] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <label className="block text-xs font-medium text-[#57473D] mb-1">
                Lời nguyện kết ở chân bản PDF
              </label>
              <textarea
                rows={2}
                value={metaForm.closing_vow}
                onChange={(e) => setMetaForm({ ...metaForm, closing_vow: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17]"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveMeta()}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Lưu toàn bộ cấu hình Đầu trang &amp; PDF</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
