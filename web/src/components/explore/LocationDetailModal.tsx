import React, { useEffect, useState } from 'react';
import { X, Heart, MapPin, Star, Camera, Compass } from 'lucide-react';
import { usePlacesStore, ResolvedLocationData } from '../../stores/places.store';
import {
  useT,
  translateLocateCategory,
  localizePlaceName,
  localizeCityName,
} from '../../stores/language.store';

export interface LocationCardTarget {
  id?: string;
  name?: string;
  locationName?: string;
  title?: string;
  city?: string;
  country?: string;
  category?: string;
  address?: string;
  lat?: number | null;
  lng?: number | null;
  rating?: number;
  description?: string;
  signatureDishes?: string[];
  checkInCount?: number;
  image?: string | null;
  photoUri?: string | null;
  fallbackPhotoUri?: string | null;
}

interface LocationDetailModalProps {
  visible: boolean;
  target: LocationCardTarget | null;
  onClose: () => void;
}

function normalizePlaceKey(name?: string, city?: string) {
  const norm = (v?: string) =>
    String(v || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  return `${norm(city || 'global') || 'global'}::${norm(name || 'spot')}`;
}

export default function LocationDetailModal({
  visible,
  target,
  onClose,
}: LocationDetailModalProps) {
  const { t, language } = useT();
  const isVi = language === 'vi';
  const { favoritePlaces, toggleFavoritePlace, resolveLocationCard } = usePlacesStore();
  const [resolved, setResolved] = useState<ResolvedLocationData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !target) {
      setResolved(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.resolve(
      resolveLocationCard({
        name: target.name || target.locationName || target.title || '',
        city: target.city || '',
        lat: target.lat ?? null,
        lng: target.lng ?? null,
        fallbackPhotoUri: target.fallbackPhotoUri || target.image || target.photoUri || '',
      })
    )
      .then((res) => {
        if (!cancelled) setResolved(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    visible,
    target?.name,
    target?.locationName,
    target?.city,
    target?.fallbackPhotoUri,
    target?.image,
    resolveLocationCard,
  ]);

  if (!visible || !target) return null;

  const place = resolved?.place || {
    id: target.id || normalizePlaceKey(target.name || target.locationName, target.city),
    placeKey: normalizePlaceKey(target.name || target.locationName, target.city),
    name: target.name || target.locationName || target.title || (isVi ? 'Địa điểm' : 'Location'),
    city: target.city || '',
    category: target.category || 'Sights',
    address: target.address || target.city || '',
    lat: target.lat ?? undefined,
    lng: target.lng ?? undefined,
    rating: target.rating || 4.7,
    description: target.description || '',
    signatureDishes: target.signatureDishes || [],
    checkInCount: target.checkInCount || 0,
    image: target.image || target.fallbackPhotoUri || target.photoUri || null,
  };

  const photos =
    Array.isArray(resolved?.photos) && resolved.photos.length > 0
      ? resolved.photos
      : target.image || target.fallbackPhotoUri || target.photoUri
      ? [
          {
            url: String(target.image || target.fallbackPhotoUri || target.photoUri),
            source: 'LOCATE',
            provider: 'Traveler Reference',
          },
        ]
      : [];

  const placeKey = place.placeKey || normalizePlaceKey(place.name, place.city);
  const isFavorited = favoritePlaces.some(
    (f) => f.placeKey === placeKey || (place.id && f.id === place.id)
  );

  const handleToggleFav = () => {
    toggleFavoritePlace({
      ...place,
      placeKey,
      name: place.name,
      imageUrl: photos[0]?.url || place.image || null,
      source: photos[0]?.source || 'LOCATE',
    });
  };

  return (
    <div
      data-testid="web-location-detail-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#1C1D21] border border-[#E3E6E0] dark:border-[#2A2D35] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 bg-white/95 dark:bg-[#1C1D21]/95 backdrop-blur-xs border-b border-[#E3E6E0] dark:border-[#2A2D35]">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B7A75]">
            {t('locateModal.cardPrefix')} · {place.city || t('nav.explore')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="web-location-favorite-btn"
              onClick={handleToggleFav}
              aria-label={
                isFavorited
                  ? isVi
                    ? 'Bỏ yêu thích địa điểm'
                    : 'Remove favorite location'
                  : isVi
                  ? 'Lưu địa điểm yêu thích'
                  : 'Save favorite location'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-extrabold transition ${
                isFavorited
                  ? 'bg-red-50 border-red-300 text-red-600 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300'
                  : 'border-[#E3E6E0] dark:border-[#2A2D35] text-slate-600 dark:text-slate-300 hover:border-red-300'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavorited ? 'fill-current' : ''}`} />
              <span>{isFavorited ? t('locateModal.saved') : t('locateModal.favorite')}</span>
            </button>
            <button
              type="button"
              data-testid="web-location-detail-close"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#24262C] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {loading ? (
            <div className="h-52 rounded-2xl border border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-center text-xs font-bold text-slate-500">
              {t('locateModal.loadingPhotos')}
            </div>
          ) : photos.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {photos.map((ph, idx) => {
                const isCommunity = ph.source === 'USER_CONTRIBUTED';
                return (
                  <div
                    key={`${ph.url}-${idx}`}
                    className={`relative rounded-2xl overflow-hidden bg-slate-200 dark:bg-[#121316] shrink-0 ${
                      photos.length === 1 ? 'w-full h-60' : 'w-64 h-56'
                    }`}
                  >
                    <img
                      src={ph.url}
                      alt={place.name}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold text-white ${
                        isCommunity ? 'bg-[#0B7A75]' : 'bg-[#0E1B2C]/80'
                      }`}
                    >
                      {isCommunity ? <Camera className="w-3 h-3" /> : <Compass className="w-3 h-3" />}
                      {isCommunity ? t('locateModal.communityPhoto') : t('locateModal.locatePhoto')}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-44 rounded-2xl bg-slate-100 dark:bg-[#16181D] flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <MapPin className="w-6 h-6 text-[#0B7A75]" />
              <span>{t('locateModal.noPhotos')}</span>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-[10px] font-black uppercase">
                {translateLocateCategory(place.category, t)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600">
                <Star className="w-3.5 h-3.5 fill-current" /> {Number(place.rating || 4.7).toFixed(1)}
              </span>
              {Number(place.checkInCount || 0) > 0 && (
                <span className="text-xs font-bold text-[#0B7A75]">
                  · {place.checkInCount} {isVi ? 'lượt check-in của du khách' : 'traveler check-ins'}
                </span>
              )}
            </div>

            <h3 className="text-xl font-black text-[#0E1B2C] dark:text-white">{localizePlaceName(place.name, language)}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0B7A75] shrink-0" />
              <span>{place.address || localizeCityName(place.city, language) || (isVi ? 'Địa điểm toàn cầu' : 'Worldwide Location')}</span>
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
              {place.description ||
                (isVi
                  ? 'Điểm đến đã được xác thực trong mục Khám phá & Locate của Nomadix. Hãy yêu thích địa điểm này để tự động gợi ý đưa vào Lịch trình tiếp theo của bạn.'
                  : 'Verified destination indexed in Nomadix Explore & Locate. Favorite this place to automatically surface it inside your next Trip Plan.')}
            </p>
            {Array.isArray(place.signatureDishes) && place.signatureDishes.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-1.5">
                {place.signatureDishes.map((dish) => (
                  <span
                    key={dish}
                    className="px-2.5 py-1 rounded-full bg-[#F5F6F2] dark:bg-[#24262C] border border-[#E3E6E0] dark:border-[#2A2D35] text-[11px] font-bold"
                  >
                    {dish}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
