import React, { useState } from 'react';
import { X, Plus, Clock, MapPin } from 'lucide-react';
import { useItineraryStore } from '../../stores/itinerary.store';

interface Props {
  visible: boolean;
  tripId: string;
  dayNumber: number;
  city: string;
  defaultCoords?: { lat: number; lng: number } | null;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: 'ATTRACTION' | 'RESTAURANT' | 'HOTEL' | 'CUSTOM'; label: string }> = [
  { id: 'ATTRACTION', label: 'Attraction & Sights' },
  { id: 'RESTAURANT', label: 'Food & Cafe' },
  { id: 'HOTEL', label: 'Hotel / Base Hub' },
  { id: 'CUSTOM', label: 'Custom Activity' },
];

export default function AddStopModal({
  visible,
  tripId,
  dayNumber,
  city,
  defaultCoords,
  onClose,
}: Props) {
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
      setError('Enter at least 2 characters for the stop name.');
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
          address: `${city} Center`,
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
              Day {dayNumber} · {city}
            </p>
            <h2 className="text-lg font-extrabold">Add Custom Stop</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#2A2D35] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">Place / Activity Name</label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-[#0B7A75] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="web-add-stop-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g. ${city} Sunset Market`}
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as typeof activityType)}
                className="w-full h-10 px-2.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#0B7A75]" /> Start Time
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
            <label className="block text-xs font-bold mb-1">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Booking ref, entry fee, or insider reminder"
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="web-add-stop-submit-btn"
              className="px-4 h-9 rounded-xl bg-[#0B7A75] hover:bg-[#096460] text-white text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'Adding...' : 'Add to Day'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
