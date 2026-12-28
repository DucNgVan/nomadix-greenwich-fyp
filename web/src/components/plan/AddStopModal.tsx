import React, { useState } from 'react';
import { X, Plus, Clock, MapPin } from 'lucide-react';
import { useItineraryStore } from '../../stores/itinerary.store';
import { useT } from '../../stores/language.store';

interface Props {
  visible: boolean;
  tripId: string;
  dayNumber: number;
  city: string;
  defaultCoords?: { lat: number; lng: number } | null;
  onClose: () => void;
}

const CATEGORIES: Array<{
  id: 'ATTRACTION' | 'RESTAURANT' | 'HOTEL' | 'CUSTOM';
  labelEn: string;
  labelVi: string;
}> = [
  { id: 'ATTRACTION', labelEn: 'Attraction & Sights', labelVi: 'Tham quan & Cảnh đẹp' },
  { id: 'RESTAURANT', labelEn: 'Food & Cafe', labelVi: 'Ẩm thực & Cà phê' },
  { id: 'HOTEL', labelEn: 'Hotel / Base Hub', labelVi: 'Khách sạn / Điểm lưu trú' },
  { id: 'CUSTOM', labelEn: 'Custom Activity', labelVi: 'Hoạt động tùy chỉnh' },
];

export default function AddStopModal({
  visible,
  tripId,
  dayNumber,
  city,
  defaultCoords,
  onClose,
}: Props) {
  const { language } = useT();
  const isVi = language === 'vi';
  const { addDayStop } = useItineraryStore();
  const [title, setTitle] = useState('');
  const [activityType, setActivityType] = useState<'ATTRACTION' | 'RESTAURANT' | 'HOTEL' | 'CUSTOM'>('ATTRACTION');
  const [startTime, setStartTime] = useState('14:00');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!visible) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (clean.length < 2) {
      setError(
        isVi
          ? 'Vui lòng nhập ít nhất 2 ký tự cho tên điểm dừng.'
          : 'Enter at least 2 characters for the stop name.'
      );
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await addDayStop(tripId, dayNumber, {
        title: clean,
        activityType,
        startTime: startTime || '14:00',
        notes: notes.trim() || undefined,
        location: {
          name: clean,
          address: isVi ? `Trung tâm ${city}` : `${city} Center`,
          coordinates: {
            lat: Number(defaultCoords?.lat ?? 17.9757),
            lng: Number(defaultCoords?.lng ?? 102.6331),
          },
        },
      });
      setTitle('');
      setNotes('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      data-testid="web-add-stop-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md nx-card p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B7A75]">
              {isVi ? `Ngày ${dayNumber}` : `Day ${dayNumber}`} · {city}
            </p>
            <h2 className="text-lg font-extrabold">
              {isVi ? 'Thêm điểm dừng tùy chỉnh' : 'Add Custom Stop'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#2A2D35] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">
              {isVi ? 'Tên địa điểm / Hoạt động' : 'Place / Activity Name'}
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-[#0B7A75] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="web-add-stop-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isVi ? `VD: Chợ đêm ${city}` : `e.g. ${city} Sunset Market`}
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold mb-1">
                {isVi ? 'Danh mục' : 'Category'}
              </label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as typeof activityType)}
                className="w-full h-10 px-2.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isVi ? c.labelVi : c.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#0B7A75]" />{' '}
                {isVi ? 'Giờ bắt đầu' : 'Start Time'}
              </label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="14:00"
                className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              {isVi ? 'Ghi chú (Không bắt buộc)' : 'Notes (Optional)'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isVi
                  ? 'Mã đặt chỗ, giá vé vào cổng hoặc lưu ý riêng'
                  : 'Booking ref, entry fee, or insider reminder'
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs"
            />
          </div>

          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-9 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-bold"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="web-add-stop-submit-btn"
              className="px-4 h-9 rounded-xl bg-[#0B7A75] hover:bg-[#096460] text-white text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? isVi
                    ? 'Đang thêm...'
                    : 'Adding...'
                  : isVi
                  ? 'Thêm vào ngày'
                  : 'Add to Day'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
