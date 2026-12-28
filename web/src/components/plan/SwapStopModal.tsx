import React, { useEffect, useState } from 'react';
import { X, ArrowLeftRight, Sparkles, MapPin } from 'lucide-react';
import {
  AlternativeSpot,
  StopItem,
  TripDay,
  useItineraryStore,
} from '../../stores/itinerary.store';
import { translateCategoryBadge, useT } from '../../stores/language.store';

interface Props {
  visible: boolean;
  tripId: string;
  dayNumber: number;
  stop: StopItem | null;
  allDays: TripDay[];
  onClose: () => void;
}

export default function SwapStopModal({
  visible,
  tripId,
  dayNumber,
  stop,
  allDays,
  onClose,
}: Props) {
  const { t, language } = useT();
  const isVi = language === 'vi';
  const { fetchDayAlternatives, editDayStop } = useItineraryStore();
  const [alternatives, setAlternatives] = useState<AlternativeSpot[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !stop) return;
    setLoading(true);
    fetchDayAlternatives(tripId, dayNumber, stop.id)
      .then((list) => setAlternatives(list))
      .finally(() => setLoading(false));
  }, [visible, tripId, dayNumber, stop, fetchDayAlternatives]);

  if (!visible || !stop) return null;

  const otherDays = allDays.filter((d) => d.dayNumber !== dayNumber);

  const handleSwapWithAlt = async (alt: AlternativeSpot) => {
    await editDayStop(tripId, dayNumber, {
      action: 'SWAP_NEW',
      targetStopId: stop.id,
      replacementStop: { ...alt },
    });
    onClose();
  };

  const handleCrossDaySwap = async (otherDayNumber: number, otherStopId: string) => {
    await editDayStop(tripId, dayNumber, {
      action: 'CROSS_DAY_SWAP',
      targetStopId: stop.id,
      sourceDayNumber: otherDayNumber,
      sourceStopId: otherStopId,
    });
    onClose();
  };

  return (
    <div
      data-testid="web-swap-stop-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto nx-card p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B7A75]">
              {isVi ? `Chỉnh sửa điểm dừng · Ngày ${dayNumber}` : `Direct Stop Editor · Day ${dayNumber}`}
            </p>
            <h2 className="text-lg font-extrabold">
              {isVi ? `Đổi “${stop.name}”` : `Swap “${stop.name}”`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isVi
                ? 'Bộ tối ưu tuyến đường tự động tính lại thời gian & lộ trình không đi vòng trong <50ms.'
                : 'Route optimizer automatically recalculates times & zero-zigzag order in <50ms.'}
            </p>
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

        {/* Corridor Alternatives */}
        <div className="space-y-2.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#0B7A75]" />{' '}
            {isVi ? 'Đề xuất trên cùng tuyến' : 'Corridor Alternatives'}
          </div>
          {loading ? (
            <div className="text-xs text-slate-500 py-4 text-center">
              {isVi ? 'Đang tìm lựa chọn gần đó...' : 'Finding nearby alternatives...'}
            </div>
          ) : alternatives.length === 0 ? (
            <div className="text-xs text-slate-500 py-3">
              {isVi ? 'Không tìm thấy điểm thay thế phù hợp trên tuyến.' : 'No corridor alternatives returned.'}
            </div>
          ) : (
            <div className="space-y-2">
              {alternatives.map((alt) => (
                <div
                  key={alt.id}
                  className="p-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-extrabold">{alt.name}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3 h-3" />{' '}
                      {translateCategoryBadge(alt.category || 'Attraction', t)}
                      {alt.distanceKm
                        ? isVi
                          ? ` · cách ${alt.distanceKm} km`
                          : ` · ${alt.distanceKm} km away`
                        : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`web-swap-apply-${alt.id}`}
                    onClick={() => handleSwapWithAlt(alt)}
                    className="px-3 py-1.5 rounded-lg bg-[#0B7A75] text-white text-xs font-extrabold hover:bg-[#096460]"
                  >
                    {isVi ? 'Thay thế' : 'Replace'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cross-Day Swap */}
        {otherDays.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-[#E3E6E0] dark:border-[#2A2D35]">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#0B7A75]" />{' '}
              {isVi ? 'Đổi chéo giữa các ngày' : 'Cross-Day Swap'}
            </div>
            <div className="space-y-2">
              {otherDays.map((d) =>
                d.items.slice(0, 3).map((other) => (
                  <div
                    key={`${d.dayNumber}-${other.id}`}
                    className="p-2.5 rounded-xl bg-[#F5F6F2] dark:bg-[#121316] flex items-center justify-between gap-2"
                  >
                    <div className="text-xs">
                      <span className="font-extrabold text-[#0B7A75]">
                        {isVi ? `Ngày ${d.dayNumber}:` : `Day ${d.dayNumber}:`}
                      </span>{' '}
                      <span className="font-bold">{other.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCrossDaySwap(d.dayNumber, other.id)}
                      className="px-2.5 py-1 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-[11px] font-extrabold"
                    >
                      {isVi ? 'Đổi' : 'Swap'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
