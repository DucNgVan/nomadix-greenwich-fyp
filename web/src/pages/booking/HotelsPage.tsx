import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Search,
  Star,
  MapPin,
  X,
  CheckCircle2,
  CreditCard,
  Sparkles,
  MessageSquareQuote,
  Calendar,
  Users,
  SlidersHorizontal,
  ArrowLeft,
} from 'lucide-react';
import { UnifiedHotel, useBookingStore } from '../../stores/booking.store';
import { GlobalCity, usePlacesStore } from '../../stores/places.store';
import { usePaymentStore, PENDING_VNPAY_BOOKING_KEY } from '../../stores/payment.store';
import { useAuthStore } from '../../stores/auth.store';
import { formatDisplayMoney, useCurrencyStore } from '../../stores/currency.store';
import { useT } from '../../stores/language.store';

const QUICK_CITIES = ['Da Nang', 'Hoi An', 'Hanoi', 'Da Lat', 'Ho Chi Minh', 'London', 'Tokyo', 'Paris', 'Seoul', 'Bangkok', 'Singapore', 'Vientiane'];

const STAY_VIBES = [
  { id: 'vibe-1', labelEn: 'Beachfront', labelVi: 'Hướng biển', destination: 'Da Nang' },
  { id: 'vibe-2', labelEn: 'Mountain Escape', labelVi: 'Nghỉ dưỡng núi', destination: 'Sapa' },
  { id: 'vibe-3', labelEn: '5-Star Luxury', labelVi: 'Sang trọng 5 sao', destination: 'Tokyo' },
  { id: 'vibe-4', labelEn: 'Heritage Villa', labelVi: 'Biệt thự di sản', destination: 'Hoi An' },
  { id: 'vibe-5', labelEn: 'Eco Glamping', labelVi: 'Glamping sinh thái', destination: 'Da Lat' },
];

function getVibeLabel(v: (typeof STAY_VIBES)[number], isVi: boolean): string {
  return isVi ? v.labelVi : v.labelEn;
}

const CITY_VI_LABELS: Record<string, string> = {
  'Da Nang': 'Đà Nẵng',
  'Hoi An': 'Hội An',
  Hanoi: 'Hà Nội',
  'Da Lat': 'Đà Lạt',
  'Ho Chi Minh': 'TP. Hồ Chí Minh',
  Tokyo: 'Tokyo',
  Paris: 'Paris',
  Seoul: 'Seoul',
  Bangkok: 'Bangkok',
  Singapore: 'Singapore',
  London: 'Luân Đôn',
  Vientiane: 'Viêng Chăn',
};

const FEATURED_STAYS: UnifiedHotel[] = [
  {
    id: 'curated-dn-vinpearl',
    name: 'Vinpearl Resort & Spa',
    city: 'Da Nang',
    address: 'Da Nang Bay · Oceanfront',
    starRating: 5,
    reviewScore: 4.9,
    pricePerNight: 1850000,
    currency: 'VND',
    heroPhoto:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=900&auto=format&fit=crop',
  },
  {
    id: 'curated-ha-anantara',
    name: 'Anantara Resort & Spa',
    city: 'Hoi An',
    address: 'Hoi An Ancient River',
    starRating: 5,
    reviewScore: 4.8,
    pricePerNight: 2400000,
    currency: 'VND',
    heroPhoto:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=900&auto=format&fit=crop',
  },
];

const NEARBY_GPS_STAYS: (UnifiedHotel & { distance: string; distanceVi: string })[] = [
  {
    id: 'nearby-1',
    name: 'Vinpearl Resort & Spa Da Nang',
    city: 'Da Nang',
    address: 'Non Nuoc Beach, Da Nang',
    starRating: 5,
    reviewScore: 9.4,
    pricePerNight: 2450000,
    currency: 'VND',
    heroPhoto:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=800&auto=format&fit=crop',
    distance: '0.8 km from your current GPS location',
    distanceVi: 'Cách vị trí GPS hiện tại 0,8 km',
  },
  {
    id: 'nearby-2',
    name: 'Novotel Danang Premier Han River',
    city: 'Da Nang',
    address: 'Bach Dang, Da Nang',
    starRating: 5,
    reviewScore: 9.1,
    pricePerNight: 1850000,
    currency: 'VND',
    heroPhoto:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=800&auto=format&fit=crop',
    distance: '1.2 km from your current GPS location',
    distanceVi: 'Cách vị trí GPS hiện tại 1,2 km',
  },
  {
    id: 'nearby-3',
    name: 'Haian Beach Hotel & Spa',
    city: 'Da Nang',
    address: 'My Khe Beach, Da Nang',
    starRating: 4,
    reviewScore: 8.9,
    pricePerNight: 1250000,
    currency: 'VND',
    heroPhoto:
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?q=80&w=800&auto=format&fit=crop',
    distance: '2.1 km from your current GPS location',
    distanceVi: 'Cách vị trí GPS hiện tại 2,1 km',
  },
];

const ROOM_TIERS = [
  {
    id: 'DELUXE',
    labelEn: 'Deluxe King Room',
    labelVi: 'Phòng Deluxe Giường King',
    multiplier: 1,
    perksEn: 'Breakfast included · Free Wi-Fi',
    perksVi: 'Bao gồm bữa sáng · Wi-Fi miễn phí',
  },
  {
    id: 'SUITE',
    labelEn: 'Panoramic Suite',
    labelVi: 'Phòng Suite Toàn Cảnh',
    multiplier: 1.35,
    perksEn: 'Ocean/City balcony · Late checkout',
    perksVi: 'Ban công hướng biển/thành phố · Trả phòng muộn',
  },
];

export default function HotelsPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const {
    hotels,
    planBookingFlow,
    isLoadingHotels,
    error: bookingError,
    searchHotels,
    fetchHotelDetails,
    fetchHotelReviews,
    recordBookedHotel,
    markPlanBookingCompleted,
  } = useBookingStore();
  const searchGlobalCities = usePlacesStore((s) => s.searchGlobalCities);
  const displayCurrency = useCurrencyStore((s) => s.displayCurrency);
  void displayCurrency;
  const { t, language } = useT();
  const isVi = language === 'vi';
  void t;
  const { cards, fetchCards, processCheckoutPayment, isProcessing } = usePaymentStore();

  useEffect(() => {
    fetchCards?.().catch(() => {});
  }, [fetchCards]);

  const [cityQuery, setCityQuery] = useState('Da Nang');
  const [selectedCityMeta, setSelectedCityMeta] = useState<{
    name: string;
    countryCode?: string;
    lat?: number;
    lng?: number;
  } | null>(null);
  const [citySuggestions, setCitySuggestions] = useState<GlobalCity[]>([]);
  const cityReqSeqRef = React.useRef(0);
  const [checkIn, setCheckIn] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [checkOut, setCheckOut] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 17);
    return d.toISOString().slice(0, 10);
  });
  const [guests, setGuests] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);

  const handleCityQueryChange = (val: string) => {
    setCityQuery(val);
    setSelectedCityMeta(null);
    const trimmed = val.trim();
    const seq = ++cityReqSeqRef.current;
    if (trimmed.length < 2 || typeof searchGlobalCities !== 'function') {
      setCitySuggestions([]);
      return;
    }
    Promise.resolve(searchGlobalCities(trimmed, 8))
      .then((res) => {
        if (seq !== cityReqSeqRef.current) return;
        setCitySuggestions(Array.isArray(res) ? res : []);
      })
      .catch(() => {
        if (seq === cityReqSeqRef.current) setCitySuggestions([]);
      });
  };

  useEffect(() => {
    if (!planBookingFlow || planBookingFlow.type !== 'HOTEL') return;
    const targetCity = planBookingFlow.destinationCity || 'Da Nang';
    setCityQuery(targetCity);
    if (planBookingFlow.startDate) setCheckIn(planBookingFlow.startDate);
    if (planBookingFlow.endDate) setCheckOut(planBookingFlow.endDate);
    if (planBookingFlow.guests) setGuests(planBookingFlow.guests);
    searchHotels({
      city: targetCity,
      checkIn: planBookingFlow.startDate || checkIn,
      checkOut: planBookingFlow.endDate || checkOut,
      guests: planBookingFlow.guests || guests,
      rooms,
    });
  }, [planBookingFlow?.destinationCity, planBookingFlow?.startDate, planBookingFlow?.endDate]);

  // Selected Hotel Modal State
  const [selectedHotel, setSelectedHotel] = useState<UnifiedHotel | null>(null);
  const [galleryPhotos, setGalleryPhotos] = useState<string[]>([]);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [description, setDescription] = useState('');
  const [reviews, setReviews] = useState<{ author?: string; score?: number; comment?: string }[]>([]);
  const [roomTier, setRoomTier] = useState('DELUXE');
  const [guestName, setGuestName] = useState(authUser?.fullName || '');
  const [paymentMethod, setPaymentMethod] = useState<'STRIPE' | 'VNPAY'>('STRIPE');
  const [hotelPayError, setHotelPayError] = useState<string | null>(null);
  const [confirmedVoucher, setConfirmedVoucher] = useState<string | null>(null);

  const nights = Math.max(
    1,
    Math.round(
      (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)
    ) || 1
  );

  const triggerSearch = (
    cityOverride?: string,
    metaOverride?: { countryCode?: string; lat?: number; lng?: number } | null
  ) => {
    const targetCity = (cityOverride ?? cityQuery).trim() || 'Da Nang';
    const meta = metaOverride !== undefined ? metaOverride : selectedCityMeta;
    setCityQuery(targetCity);
    if (cityOverride && metaOverride === undefined) {
      setSelectedCityMeta(null);
    }
    setCitySuggestions([]);
    searchHotels({
      city: targetCity,
      ...(meta?.countryCode ? { countryCode: meta.countryCode } : {}),
      ...(typeof meta?.lat === 'number' ? { lat: meta.lat } : {}),
      ...(typeof meta?.lng === 'number' ? { lng: meta.lng } : {}),
      checkIn,
      checkOut,
      guests,
      rooms,
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSearch();
    setIsSearchExpanded(false);
  };

  const openHotelModal = async (hotel: UnifiedHotel) => {
    setSelectedHotel(hotel);
    setConfirmedVoucher(null);
    setActivePhotoIdx(0);
    setGuestName(authUser?.fullName || (isVi ? 'Du khách' : 'Traveler'));
    const seedPhotos = [hotel.heroPhoto || hotel.thumbnailUrl].filter(Boolean) as string[];
    setGalleryPhotos(seedPhotos);
    setDescription('');
    setReviews([]);

    const [details, rev] = await Promise.all([
      fetchHotelDetails(hotel.id),
      fetchHotelReviews(hotel.id),
    ]);

    if (details?.photos && details.photos.length > 0) {
      setGalleryPhotos(details.photos);
    }
    if (details?.description) {
      setDescription(details.description);
    }
    if (Array.isArray(rev?.reviews)) {
      setReviews(rev.reviews as { author?: string; score?: number; comment?: string }[]);
    }
  };

  const activeRoom = ROOM_TIERS.find((r) => r.id === roomTier) || ROOM_TIERS[0];
  const roundByCurrency = (val: number, cur = 'VND') => {
    const up = String(cur || 'VND').toUpperCase();
    return up === 'VND' || up === 'JPY' || up === 'KRW'
      ? Math.round(val)
      : Math.round(val * 100) / 100;
  };
  const computedStayTotal = selectedHotel
    ? roundByCurrency(
        (selectedHotel.pricePerNight || 0) * nights * rooms * activeRoom.multiplier,
        selectedHotel.currency || 'VND'
      )
    : 0;

  const handleConfirmHotelPay = async () => {
    if (!selectedHotel) return;
    setHotelPayError(null);
    const defaultCard = cards.find((c) => c.isDefault) || cards[0];
    try {
      const payRes = await processCheckoutPayment({
        bookingType: 'HOTEL',
        amount: computedStayTotal,
        currency: selectedHotel.currency || 'VND',
        paymentMethod,
        cardLast4: paymentMethod === 'VNPAY' ? undefined : defaultCard?.last4,
        description: `${selectedHotel.name} (${nights} nights)`,
      });

      const voucherCode = `NX-HTL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const hotelDraft = {
        id: `htl-bk-${Date.now()}`,
        voucherCode,
        hotel: selectedHotel,
        checkIn,
        checkOut,
        guests,
        rooms,
        guestName: guestName || authUser?.fullName || (isVi ? 'Du khách' : 'Traveler'),
        totalAmount: computedStayTotal,
        paymentRef: payRes.transactionReference,
        cardLast4: paymentMethod === 'VNPAY' ? undefined : defaultCard?.last4,
        bookedAt: new Date().toISOString(),
      };

      if (payRes.status === 'REDIRECT_REQUIRED' && payRes.checkoutUrl) {
        try {
          sessionStorage.setItem(
            PENDING_VNPAY_BOOKING_KEY,
            JSON.stringify({ kind: 'HOTEL', payload: hotelDraft })
          );
        } catch {
          // ignore
        }
        window.location.assign(payRes.checkoutUrl);
        return;
      }

      recordBookedHotel(hotelDraft);
      if (planBookingFlow?.type === 'HOTEL') {
        markPlanBookingCompleted({ kind: 'HOTEL', bookingId: hotelDraft.id });
      }
      setConfirmedVoucher(voucherCode);
    } catch (err: unknown) {
      setHotelPayError(
        (err as Error)?.message ||
          (isVi ? 'Thanh toán thất bại. Vui lòng thử lại.' : 'Payment failed. Please try again.')
      );
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {planBookingFlow?.type === 'HOTEL' && (
        <div
          data-testid="web-hotels-return-to-plan-banner"
          className="rounded-2xl border border-[#0B7A75]/40 bg-emerald-50/60 dark:bg-emerald-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white">
            {isVi ? 'Đang tìm lưu trú tại' : 'Finding stay in'}{' '}
            <span className="text-[#0B7A75]">{planBookingFlow.destinationCity}</span> ({planBookingFlow.startDate} → {planBookingFlow.endDate})
          </div>
          <button
            type="button"
            onClick={() => {
              useBookingStore.setState((s) => ({
                planBookingFlow: s.planBookingFlow ? { ...s.planBookingFlow, resumeWizard: s.planBookingFlow.mode === 'WIZARD' } : null,
              }));
              navigate(
                planBookingFlow.mode === 'TRIP_DETAIL' && planBookingFlow.tripId
                  ? `/plan/${encodeURIComponent(planBookingFlow.tripId)}`
                  : '/plan'
              );
            }}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0B7A75] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {isVi ? 'Quay lại Lịch trình' : 'Return to Plan'}
          </button>
        </div>
      )}
      {/* 1:1 Mobile Header */}
      <div className="space-y-0.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {isVi ? 'Chọn nơi lưu trú' : 'Where to stay'}
        </p>
        <h1 className="text-2xl font-black tracking-tight text-[#0E1B2C] dark:text-white">
          {isVi
            ? `Khách sạn tại ${CITY_VI_LABELS[cityQuery] || cityQuery || 'Đà Nẵng'}`
            : `Hotels in ${cityQuery || 'Da Nang'}`}
        </h1>
      </div>

      {/* Horizontal Quick City Chips (1:1 Mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {QUICK_CITIES.map((city) => {
          const isSelected = cityQuery.toLowerCase() === city.toLowerCase();
          return (
            <button
              key={city}
              type="button"
              data-testid={`web-hotel-city-chip-${city}`}
              onClick={() => triggerSearch(city)}
              className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border transition ${
                isSelected
                  ? 'bg-[#0E1B2C] text-white border-[#0E1B2C] dark:bg-white dark:text-[#0E1B2C]'
                  : 'bg-white dark:bg-[#1C1D21] border-[#E3E6E0] dark:border-[#2A2D35] text-slate-700 dark:text-slate-300'
              }`}
            >
              {isVi ? CITY_VI_LABELS[city] || city : city}
            </button>
          );
        })}
      </div>

      {/* Collapsible Summary Card (1:1 Mobile HotelSearchScreen) */}
      {!isSearchExpanded ? (
        <div
          data-testid="web-hotel-summary-card"
          className="nx-card overflow-hidden divide-y divide-[#E3E6E0] dark:divide-[#2A2D35]"
        >
          <button
            type="button"
            onClick={() => setIsSearchExpanded(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-xs hover:bg-slate-50/70 dark:hover:bg-[#22252D] transition"
          >
            <span className="inline-flex items-center gap-2 font-extrabold text-[#0E1B2C] dark:text-white">
              <Calendar className="w-4 h-4 text-slate-500" />
              {isVi ? `${nights} đêm` : `${nights} night${nights > 1 ? 's' : ''}`}
            </span>
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              {isVi ? 'Nhận phòng' : 'Check-in'} {checkIn} · {isVi ? 'Trả phòng' : 'Check-out'} {checkOut}
            </span>
          </button>
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0E1B2C] dark:text-white">
              <Users className="w-4 h-4 text-slate-500" />
              {isVi
                ? `${guests} khách · ${rooms} phòng`
                : `${guests} guests · ${rooms} room${rooms > 1 ? 's' : ''}`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSearchExpanded(true)}
                className="h-8 px-3 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {isVi ? 'Chỉnh sửa' : 'Edit'}
              </button>
              <button
                type="button"
                disabled={isLoadingHotels}
                onClick={() => triggerSearch()}
                className="h-8 px-3.5 rounded-full bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                {isLoadingHotels
                  ? isVi
                    ? 'Đang tìm...'
                    : 'Searching...'
                  : isVi
                  ? 'Tìm lưu trú'
                  : 'Search Stays'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSearch} className="nx-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              {isVi ? 'Chỉnh sửa tìm kiếm lưu trú' : 'Edit Stay Search'}
            </span>
            <button
              type="button"
              onClick={() => setIsSearchExpanded(false)}
              className="text-xs font-bold text-slate-500 hover:text-[#0E1B2C]"
            >
              {isVi ? 'Thu gọn' : 'Collapse'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
            <div className="lg:col-span-2 relative">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isVi ? 'Thành phố điểm đến' : 'Destination City'}
              </label>
              <input
                type="text"
                data-testid="web-hotel-city-input"
                value={cityQuery}
                onChange={(e) => handleCityQueryChange(e.target.value)}
                placeholder={isVi ? 'Hà Nội, Đà Nẵng, Tokyo, Viêng Chăn...' : 'London, Tokyo, Mérida, Vientiane...'}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-sm font-bold"
              />
              {citySuggestions.length > 0 && (
                <div
                  data-testid="web-hotel-city-dropdown"
                  className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] shadow-lg divide-y divide-[#EEF0EB] dark:divide-[#2A2D35]"
                >
                  {citySuggestions.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`web-hotel-city-option-${c.id}`}
                      onClick={() => {
                        const meta = {
                          name: c.name,
                          countryCode: c.countryCode,
                          lat: c.lat,
                          lng: c.lng,
                        };
                        setSelectedCityMeta(meta);
                        setCitySuggestions([]);
                        triggerSearch(c.name, meta);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-[#24262C] flex items-center justify-between gap-2"
                    >
                      <span className="font-extrabold text-[#0E1B2C] dark:text-white truncate">
                        {c.flag ? `${c.flag} ` : ''}{c.name}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                        {c.country} ({c.countryCode})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isVi ? 'Nhận phòng' : 'Check-In'}
              </label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isVi ? 'Trả phòng' : 'Check-Out'}
              </label>
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {isVi ? 'Khách' : 'Guests'}
                </label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full h-11 px-2 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
                >
                  {[1, 2, 3, 4, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {isVi ? 'Phòng' : 'Rooms'}
                </label>
                <select
                  value={rooms}
                  onChange={(e) => setRooms(Number(e.target.value))}
                  className="w-full h-11 px-2 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoadingHotels}
              className="h-11 px-4 rounded-xl bg-[#0E1B2C] hover:bg-[#16273E] dark:bg-white dark:text-[#0E1B2C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              <span>
                {isLoadingHotels
                  ? isVi
                    ? 'Đang tìm...'
                    : 'Searching...'
                  : isVi
                  ? 'Tìm lưu trú'
                  : 'Search Stays'}
              </span>
            </button>
          </div>
        </form>
      )}

      {bookingError && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-xs font-bold text-red-700 dark:text-red-300">
          {bookingError}
        </div>
      )}

      {/* Live Search Results */}
      {hotels.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
            {isVi ? `Lưu trú khả dụng (${hotels.length})` : `Available Stays (${hotels.length})`}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hotels.map((hotel) => (
              <div key={hotel.id} className="nx-card overflow-hidden flex flex-col sm:flex-row">
                <div className="sm:w-40 h-44 sm:h-auto shrink-0 bg-slate-200 dark:bg-[#121316]">
                  {hotel.heroPhoto || hotel.thumbnailUrl ? (
                    <img
                      src={hotel.heroPhoto || hotel.thumbnailUrl}
                      alt={hotel.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Building2 className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-extrabold leading-snug">{hotel.name}</h3>
                      {hotel.reviewScore && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#0E1B2C] text-white text-xs font-extrabold shrink-0">
                          {hotel.reviewScore}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-amber-500 mt-1">
                      {Array.from({ length: Math.min(5, Math.max(1, hotel.starRating || 4)) }).map(
                        (_, i) => (
                          <Star key={i} className="w-3 h-3 fill-current" />
                        )
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {hotel.address || hotel.city}
                    </p>
                  </div>
                  <div className="flex items-end justify-between border-t border-[#E3E6E0] dark:border-[#2A2D35] pt-3">
                    <div>
                      <div className="font-mono text-base font-extrabold text-[#0B7A75]">
                        {formatDisplayMoney(hotel.pricePerNight, hotel.currency || 'VND')}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {isVi ? `mỗi đêm · lưu trú ${nights} đêm` : `per night · ${nights} nights stay`}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`web-hotel-select-${hotel.id}`}
                      onClick={() => openHotelModal(hotel)}
                      className="px-4 h-9 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold"
                    >
                      {isVi ? 'Chọn phòng' : 'Select Room'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Explore By Vibe (1:1 Mobile) */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
          {isVi ? 'Khám phá theo phong cách' : 'Explore By Vibe'}
        </h2>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {STAY_VIBES.map((vibe) => {
            const active = cityQuery.toLowerCase() === vibe.destination.toLowerCase();
            return (
              <button
                key={vibe.id}
                type="button"
                onClick={() => triggerSearch(vibe.destination)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                  active
                    ? 'bg-[#EBF5FF] dark:bg-[#1E293B] border-[#0E1B2C] dark:border-white text-[#0E1B2C] dark:text-white'
                    : 'bg-white dark:bg-[#1C1D21] border-[#E3E6E0] dark:border-[#2A2D35] text-slate-700 dark:text-slate-300'
                }`}
              >
                {getVibeLabel(vibe, isVi)}
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Curated Stays (1:1 Mobile 2-col Spotlight) */}
      <section data-testid="web-featured-stays" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
            {isVi ? 'Điểm lưu trú tuyển chọn' : 'Featured Curated Stays'}
          </h2>
          <span className="text-xs font-bold text-[#0B7A75]">
            {isVi ? 'Tất cả 240+ ›' : 'All 240+ ›'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FEATURED_STAYS.map((stay) => (
            <button
              key={stay.id}
              type="button"
              onClick={() => openHotelModal(stay)}
              className="nx-card overflow-hidden text-left group hover:shadow-md transition"
            >
              <div className="relative h-40 overflow-hidden bg-slate-200 dark:bg-[#1A2E44]">
                <img
                  src={stay.heroPhoto}
                  alt={stay.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#0E1B2C]/85 text-white text-[11px] font-extrabold">
                  ★ {stay.reviewScore}
                </span>
              </div>
              <div className="p-4 space-y-1">
                <div className="text-sm font-extrabold line-clamp-1">{stay.name}</div>
                <div className="text-xs text-slate-500">{stay.address}</div>
                <div className="font-mono text-sm font-extrabold text-[#0E1B2C] dark:text-white pt-1">
                  {formatDisplayMoney(stay.pricePerNight, stay.currency || 'VND')}{' '}
                  <span className="font-sans text-xs font-normal text-slate-500">
                    {isVi ? '/ đêm' : '/ night'}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Nearby Stays Around You (1:1 Mobile GPS Cards) */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-[#0E1B2C] dark:text-white flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-[#0B7A75]" />
          <span>{isVi ? 'Chỗ nghỉ quanh bạn (Đà Nẵng)' : 'Nearby Stays Around You (Da Nang)'}</span>
        </h2>
        <div className="space-y-3">
          {NEARBY_GPS_STAYS.map((stay) => (
            <div
              key={stay.id}
              onClick={() => openHotelModal(stay)}
              className="nx-card p-3 flex items-center gap-3.5 cursor-pointer hover:shadow-md transition"
            >
              <img
                src={stay.heroPhoto}
                alt={stay.name}
                className="w-24 h-24 rounded-2xl object-cover shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold truncate">{stay.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold shrink-0">
                    ★ {stay.starRating}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-[#0B7A75] dark:text-emerald-400">
                  {isVi ? stay.distanceVi : stay.distance}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <div className="font-mono text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                    {formatDisplayMoney(stay.pricePerNight, stay.currency || 'VND')}{' '}
                    <span className="font-sans text-[11px] font-normal text-slate-500">
                      {isVi ? '/ đêm' : '/ night'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openHotelModal(stay);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-[11px] font-extrabold"
                  >
                    {isVi ? 'Đặt ngay' : 'Book Now'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Nomadix Squad Stay Perks Banner (1:1 Mobile) */}
      <div className="rounded-2xl bg-[#F0FDF4] dark:bg-[#142E25] border border-[#DCFCE7] dark:border-[#1E4638] p-4 flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-white/80 dark:bg-[#1E4638] flex items-center justify-center shrink-0">
          <Users className="w-5 h-5 text-[#166534] dark:text-[#4ADE80]" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-[#166534] dark:text-[#4ADE80]">
            {isVi ? 'Đặc quyền Lưu trú Nhóm Nomadix' : 'Nomadix Squad Stay Perks'}
          </div>
          <p className="text-xs text-[#2E7D5B] dark:text-[#86EFAC] mt-0.5">
            {isVi
              ? 'Đặt cho nhóm từ 3 khách trở lên để nhận ưu đãi trả phòng muộn miễn phí & tự động chia tiền.'
              : 'Book for 3+ squad travelers and unlock free late checkout & automated bill splitting.'}
          </p>
        </div>
      </div>

      {/* Hotel HD Gallery & Checkout Modal */}
      {selectedHotel && (
        <div
          data-testid="web-hotel-booking-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setSelectedHotel(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto nx-card p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B7A75]">
                  {selectedHotel.city || cityQuery} · {nights} {isVi ? 'đêm' : 'nights'}
                </p>
                <h2 className="text-xl font-extrabold">{selectedHotel.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedHotel.address}</p>
              </div>
              <button
                type="button"
                aria-label={isVi ? 'Đóng' : 'Close'}
                onClick={() => setSelectedHotel(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#2A2D35] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmedVoucher ? (
              <div data-testid="web-hotel-voucher-confirmed" className="py-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <div>
                  <h3 className="text-lg font-extrabold">
                    {isVi ? 'Đặt phòng thành công!' : 'Stay Confirmed!'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isVi
                      ? 'Phiếu xác nhận đặt phòng của bạn đã lưu tại Hồ sơ → Đặt phòng của tôi.'
                      : 'Your hotel voucher is saved under Profile → My Bookings.'}
                  </p>
                </div>
                <div className="mx-auto max-w-md rounded-2xl bg-[#0E1B2C] text-white p-5 text-left space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
                    <span>{isVi ? 'PHIẾU KHÁCH SẠN' : 'HOTEL VOUCHER'}</span>
                    <span className="font-mono font-black">{confirmedVoucher}</span>
                  </div>
                  <div className="text-base font-extrabold">{selectedHotel.name}</div>
                  <div className="text-xs text-slate-300">
                    {checkIn} → {checkOut} (
                    {isVi ? `${nights} đêm · ${rooms} phòng` : `${nights} nights · ${rooms} room`})
                  </div>
                  <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs">
                    <span>
                      {isVi ? 'Khách lưu trú:' : 'Guest:'} {guestName}
                    </span>
                    <span className="font-mono font-bold text-white">
                      {formatDisplayMoney(computedStayTotal, selectedHotel.currency || 'VND')}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {planBookingFlow && (
                    <button
                      type="button"
                      data-testid="web-hotel-return-plan-btn"
                      onClick={() => {
                        markPlanBookingCompleted({ kind: 'HOTEL' });
                        setSelectedHotel(null);
                        navigate(
                          planBookingFlow.mode === 'TRIP_DETAIL' && planBookingFlow.tripId
                            ? `/plan/${encodeURIComponent(planBookingFlow.tripId)}`
                            : '/plan'
                        );
                      }}
                      className="px-5 h-10 rounded-xl bg-[#0E1B2C] text-white text-xs font-extrabold"
                    >
                      {isVi ? 'Gắn & Quay lại Lịch trình' : 'Attach & Return to Plan'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHotel(null);
                      navigate('/profile?modal=bookings');
                    }}
                    className="px-5 h-10 rounded-xl bg-[#0B7A75] text-white text-xs font-extrabold"
                  >
                    {isVi ? 'Mở Đặt phòng của tôi' : 'Open My Bookings'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedHotel(null)}
                    className="px-4 h-10 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-bold"
                  >
                    {isVi ? 'Đóng' : 'Close'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {galleryPhotos.length > 0 && (
                  <div data-testid="web-hotel-gallery" className="space-y-2">
                    <div className="h-56 rounded-2xl overflow-hidden bg-slate-200 dark:bg-[#121316]">
                      <img
                        src={galleryPhotos[activePhotoIdx] || galleryPhotos[0]}
                        alt={selectedHotel.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {galleryPhotos.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {galleryPhotos.slice(0, 6).map((url, idx) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setActivePhotoIdx(idx)}
                            className={`w-16 h-12 rounded-xl overflow-hidden border-2 shrink-0 ${
                              idx === activePhotoIdx ? 'border-[#0B7A75]' : 'border-transparent'
                            }`}
                          >
                            <img src={url} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {description}
                  </p>
                )}

                {reviews.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <MessageSquareQuote className="w-3.5 h-3.5 text-[#0B7A75]" />{' '}
                      {isVi ? 'Đánh giá từ khách đã xác thực' : 'Verified Guest Reviews'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {reviews.slice(0, 4).map((r, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-[#F5F6F2] dark:bg-[#121316] text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>{r.author || (isVi ? 'Khách đã xác thực' : 'Verified Guest')}</span>
                            {r.score && <span className="text-[#0B7A75]">{r.score}/10</span>}
                          </div>
                          <p className="text-slate-600 dark:text-slate-400 line-clamp-2">
                            {r.comment ||
                              (isVi
                                ? 'Dịch vụ chu đáo và vị trí thuận tiện.'
                                : 'Great hospitality and prime location.')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#0B7A75]" />{' '}
                    {isVi ? 'Chọn hạng phòng' : 'Select Room Tier'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ROOM_TIERS.map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setRoomTier(tier.id)}
                        className={`p-3.5 rounded-2xl border text-left transition ${
                          roomTier === tier.id
                            ? 'border-[#0B7A75] bg-emerald-50/50 dark:bg-emerald-950/30'
                            : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                        }`}
                      >
                        <div className="text-xs font-extrabold">
                          {isVi ? tier.labelVi : tier.labelEn}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {isVi ? tier.perksVi : tier.perksEn}
                        </div>
                        <div className="font-mono text-xs font-extrabold text-[#0B7A75] mt-1.5">
                          {formatDisplayMoney(
                            roundByCurrency(
                              selectedHotel.pricePerNight * nights * rooms * tier.multiplier,
                              selectedHotel.currency || 'VND'
                            ),
                            selectedHotel.currency || 'VND'
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isVi ? 'Họ tên khách chính' : 'Lead Guest Full Name'}
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Phương thức thanh toán' : 'Payment Method'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('STRIPE')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition ${
                        paymentMethod === 'STRIPE'
                          ? 'border-[#0B7A75] bg-emerald-50/50 dark:bg-emerald-950/30 text-[#0B7A75]'
                          : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                      }`}
                    >
                      {isVi ? 'Thẻ đã lưu / Stripe' : 'Saved Card / Stripe'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('VNPAY')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition ${
                        paymentMethod === 'VNPAY'
                          ? 'border-[#0B7A75] bg-emerald-50/50 dark:bg-emerald-950/30 text-[#0B7A75]'
                          : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                      }`}
                    >
                      {isVi ? 'VNPay (ATM · Visa · QR)' : 'VNPay (ATM · Visa · QR)'}
                    </button>
                  </div>
                  {paymentMethod === 'VNPAY' && (
                    <p className="text-[11px] text-slate-500">
                      {isVi
                        ? 'Chuyển hướng sang cổng VNPay Sandbox (NCB ATM / Visa / Mastercard / QR) và tự động cấp phiếu đặt phòng khi quay lại.'
                        : 'Redirects to VNPay Sandbox (NCB ATM / Visa / Mastercard / QR) and confirms your stay voucher automatically on return.'}
                    </p>
                  )}
                  {hotelPayError && (
                    <p className="text-xs font-bold text-red-600 dark:text-red-400">
                      {hotelPayError}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-500">
                      {isVi ? `Tổng lưu trú (${nights} đêm)` : `Total Stay (${nights} nights)`}
                    </div>
                    <div className="font-mono text-lg font-extrabold text-[#0B7A75]">
                      {formatDisplayMoney(
                        computedStayTotal,
                        selectedHotel.currency || 'VND',
                        paymentMethod === 'VNPAY' ? 'VND' : undefined
                      )}
                    </div>
                    {paymentMethod === 'VNPAY' && (selectedHotel.currency || 'VND') !== 'VND' && (
                      <div className="text-[10px] text-slate-500">
                        {isVi ? 'VNPay thanh toán bằng VND' : 'VNPay settles in VND'}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="web-hotel-confirm-pay-btn"
                    disabled={isProcessing}
                    onClick={handleConfirmHotelPay}
                    className="px-5 h-10 rounded-xl bg-[#0B7A75] hover:bg-[#096460] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {isProcessing
                        ? isVi
                          ? 'Đang xử lý...'
                          : 'Processing...'
                        : paymentMethod === 'VNPAY'
                        ? isVi
                          ? 'Thanh toán qua VNPay'
                          : 'Pay with VNPay'
                        : isVi
                        ? 'Xác nhận & Xuất phiếu phòng'
                        : 'Confirm & Issue Voucher'}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
