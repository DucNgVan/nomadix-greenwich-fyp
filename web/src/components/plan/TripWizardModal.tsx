import React, { useEffect, useRef, useState } from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import {
  X,
  Sparkles,
  MapPin,
  Calendar,
  Building2,
  Gauge,
  Check,
  Search,
  Globe,
  Wallet,
  Users,
  Hotel,
  Home,
  Compass,
  Ticket,
  Images,
  Plane,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  AnchorPointInput,
  DiscoveredSpot,
  GlobalCity,
  haversineKm,
  usePlacesStore,
} from '../../stores/places.store';
import { TripItinerary } from '../../stores/itinerary.store';
import { useAuthStore } from '../../stores/auth.store';
import { useBookingStore } from '../../stores/booking.store';
import { localizeCityName, useT } from '../../stores/language.store';
import {
  buildLinkedBookingsPayload,
  computeTripEndDate,
  matchBookingsForTrip,
  resolveCityIataCode,
} from '../../utils/tripBookings';
import {
  TRENDING_DESTINATIONS,
  getCityHotelsCatalog,
  getWebCitySpotsCatalog,
  WebCuratedSpot,
} from '../../data/curatedPlaces';
import InPlanQuickBookModal from './InPlanQuickBookModal';

function RouterNavBridge({ onRegister }: { onRegister: (fn: (path: string) => void) => void }) {
  const navigate = useNavigate();
  useEffect(() => {
    onRegister((path) => navigate(path));
  }, [navigate, onRegister]);
  return null;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreated?: (trip: TripItinerary) => void;
  onNavigateBooking?: (path: string) => void;
}

const VIBE_OPTIONS = [
  { id: 'Beaches', label: 'Beaches & Nature', labelVi: 'Biển & Thiên nhiên' },
  { id: 'Food', label: 'Local Food & Dining', labelVi: 'Ẩm thực địa phương' },
  { id: 'Culture', label: 'Culture & Landmarks', labelVi: 'Văn hóa & Danh thắng' },
  { id: 'Adventure', label: 'Adventure', labelVi: 'Khám phá & Phiêu lưu' },
  { id: 'Nightlife', label: 'Nightlife & Markets', labelVi: 'Chợ đêm & Về đêm' },
  { id: 'Cafes', label: 'Cafes & Chill', labelVi: 'Cà phê & Thư giãn' },
];

const PACE_LABELS: Record<'RELAXED' | 'BALANCED' | 'PACKED', { en: string; vi: string }> = {
  RELAXED: { en: 'RELAXED', vi: 'THƯ GIÃN' },
  BALANCED: { en: 'BALANCED', vi: 'CÂN BẰNG' },
  PACKED: { en: 'PACKED', vi: 'KHÁM PHÁ MẠNH' },
};

const SPOT_CATEGORY_FILTERS = [
  { id: 'All', labelEn: 'All', labelVi: 'Tất cả' },
  { id: 'Sights', labelEn: 'Sights', labelVi: 'Tham quan' },
  { id: 'Food', labelEn: 'Food', labelVi: 'Ẩm thực' },
  { id: 'Culture', labelEn: 'Culture', labelVi: 'Văn hóa' },
  { id: 'Nature', labelEn: 'Nature', labelVi: 'Thiên nhiên' },
  { id: 'Cafes', labelEn: 'Cafes', labelVi: 'Cà phê' },
];

function localizeSpotCategory(category: string | undefined, isVi: boolean): string {
  const raw = category || 'Attraction';
  if (!isVi) return raw;
  const map: Record<string, string> = {
    All: 'Tất cả',
    Sights: 'Tham quan',
    Food: 'Ẩm thực',
    Dining: 'Ẩm thực',
    Culture: 'Văn hóa',
    Nature: 'Thiên nhiên',
    Cafes: 'Cà phê',
    Cafe: 'Cà phê',
    Saved: 'Đã lưu',
    Attraction: 'Điểm tham quan',
  };
  return map[raw] || raw;
}

function formatCountryDisplay(country: string, isVi: boolean): string {
  if (!isVi) return country;
  const map: Record<string, string> = {
    Vietnam: 'Việt Nam',
    'Việt Nam': 'Việt Nam',
    International: 'Quốc tế',
    Worldwide: 'Toàn cầu',
    Laos: 'Lào',
    Thailand: 'Thái Lan',
    Japan: 'Nhật Bản',
    'South Korea': 'Hàn Quốc',
    France: 'Pháp',
    Indonesia: 'Indonesia',
    Singapore: 'Singapore',
  };
  return map[country] || country;
}

function parseAnchorPointsText(rawText: string, isVi = false): AnchorPointInput[] {
  if (!rawText || !rawText.trim()) return [];
  return rawText
    .split(/[,;\n]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry): AnchorPointInput | null => {
      const dayMatch = entry.match(/day\s*(\d+)/i);
      const dayNumber = dayMatch ? Math.max(1, Number(dayMatch[1])) : 1;
      const timeMatch = entry.match(/(\d{1,2}:\d{2})/);
      if (!timeMatch) return null;
      const [hh, mm] = timeMatch[1].split(':');
      const normalizedTime = `${String(Number(hh)).padStart(2, '0')}:${mm}`;
      const cleanedTitle = entry
        .replace(/day\s*\d+/i, '')
        .replace(timeMatch[0], '')
        .replace(/[-:@]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        title: cleanedTitle || (isVi ? 'Điểm cố định' : 'Fixed Anchor'),
        dayNumber,
        time: normalizedTime,
        durationMinutes: 60,
      };
    })
    .filter((x): x is AnchorPointInput => Boolean(x));
}

function getDefaultStartDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return d.toISOString().slice(0, 10);
}

export default function TripWizardModal({ visible, onClose, onCreated, onNavigateBooking }: Props) {
  const { t, language } = useT();
  const isVi = language === 'vi';
  const inRouter = useInRouterContext();
  const routerNavigateRef = useRef<((path: string) => void) | null>(null);
  const isGuest = useAuthStore((s) => Boolean(s.isGuest));
  const {
    bookedTickets = [],
    bookedHotels = [],
    fetchBookings,
    startBookingFromPlan,
    clearPlanBookingFlow,
  } = useBookingStore();
  const {
    spots,
    cities,
    supportedCountries,
    favoritePlaces,
    isSearchingCities,
    searchGlobalCities,
    fetchSupportedCountries,
    searchCitySpots,
    fetchFavoritePlaces,
    launchAndSaveAiPlan,
    isLoadingSpots,
  } = usePlacesStore();

  const [step, setStep] = useState(1);
  const [selectedCountryFilter, setSelectedCountryFilter] = useState('');
  const [city, setCity] = useState('Da Nang');
  const [cityCountry, setCityCountry] = useState('Vietnam');
  const [cityCoords, setCityCoords] = useState<{ lat: number; lng: number } | null>({
    lat: 16.0544,
    lng: 108.2022,
  });
  const [citySuggestions, setCitySuggestions] = useState<GlobalCity[]>([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [tripName, setTripName] = useState('');
  const [daysCount, setDaysCount] = useState(3);
  const [startDate, setStartDate] = useState(getDefaultStartDate);
  const [stayMode, setStayMode] = useState<'skip' | 'hotel' | 'airbnb' | 'friends'>('skip');
  const [hotelName, setHotelName] = useState('');
  const [hotelBreakfastIncluded, setHotelBreakfastIncluded] = useState<boolean | null>(null);
  const [breakfastGateOpen, setBreakfastGateOpen] = useState(false);
  const [pace, setPace] = useState<'RELAXED' | 'BALANCED' | 'PACKED'>('BALANCED');
  const [travelMode, setTravelMode] = useState<'solo' | 'group'>('group');
  const [travelers, setTravelers] = useState(2);
  const [budgetPerPerson, setBudgetPerPerson] = useState(3000000);
  const [vibes, setVibes] = useState<string[]>(['Culture', 'Food']);
  const [anchorText, setAnchorText] = useState('');
  const [preferencesNote, setPreferencesNote] = useState('');
  const [selectedSpots, setSelectedSpots] = useState<DiscoveredSpot[]>([]);
  const [spotCategoryFilter, setSpotCategoryFilter] = useState<string>('All');
  const [gallerySpot, setGallerySpot] = useState<WebCuratedSpot | null>(null);
  const [companionEmail, setCompanionEmail] = useState('');
  const [companionRole] = useState<'USER'>('USER');
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [originAirport, setOriginAirport] = useState('SGN');
  const [includeMatchedArrivalFlight, setIncludeMatchedArrivalFlight] = useState(true);
  const [includeMatchedReturnFlight, setIncludeMatchedReturnFlight] = useState(true);
  const [includeMatchedHotel, setIncludeMatchedHotel] = useState(true);
  const [quickBookKind, setQuickBookKind] = useState<'FLIGHT' | 'HOTEL' | null>(null);

  // Reset or resume wizard draft cleanly whenever opened & refresh bookings/favorites/countries
  useEffect(() => {
    if (!visible) return;
    const savedFlow = useBookingStore.getState().planBookingFlow;
    if (savedFlow?.resumeWizard && savedFlow?.mode === 'WIZARD' && savedFlow.wizardDraft) {
      const dr = savedFlow.wizardDraft;
      setStep(1);
      setSelectedCountryFilter('');
      setCity(dr.city || 'Da Nang');
      setCityCountry(dr.cityCountry || 'Vietnam');
      setCityCoords(dr.cityCoords || null);
      setShowCityDropdown(false);
      setTripName(dr.tripName || '');
      setDaysCount(dr.daysCount || 3);
      setStartDate(dr.startDate || getDefaultStartDate());
      setStayMode(dr.stayMode || 'skip');
      setHotelName(dr.hotelName || '');
      setHotelBreakfastIncluded(dr.hotelBreakfastIncluded ?? null);
      setPace(dr.pace || 'BALANCED');
      setTravelMode(dr.travelMode || 'group');
      setTravelers(dr.travelers || 2);
      setBudgetPerPerson(dr.budgetPerPerson || 3000000);
      setVibes(Array.isArray(dr.vibes) && dr.vibes.length > 0 ? dr.vibes : ['Culture', 'Food']);
      setOriginAirport(dr.originAirport || 'SGN');
      setIncludeMatchedArrivalFlight(true);
      setIncludeMatchedReturnFlight(true);
      setIncludeMatchedHotel(true);
      setBreakfastGateOpen(false);
      setWizardError(null);
      clearPlanBookingFlow();
    } else {
      setStep(1);
      setSelectedCountryFilter('');
      setCity('Da Nang');
      setCityCountry('Vietnam');
      setCityCoords({ lat: 16.0544, lng: 108.2022 });
      setShowCityDropdown(false);
      setTripName('');
      setDaysCount(3);
      setStartDate(getDefaultStartDate());
      setStayMode('skip');
      setHotelName('');
      setHotelBreakfastIncluded(null);
      setBreakfastGateOpen(false);
      setPace('BALANCED');
      setTravelMode('group');
      setTravelers(2);
      setBudgetPerPerson(3000000);
      setVibes(['Culture', 'Food']);
      setAnchorText('');
      setPreferencesNote('');
      setSelectedSpots([]);
      setSpotCategoryFilter('All');
      setGallerySpot(null);
      setCompanionEmail('');
      setWizardError(null);
      setOriginAirport('SGN');
      setIncludeMatchedArrivalFlight(true);
      setIncludeMatchedReturnFlight(true);
      setIncludeMatchedHotel(true);
    }

    if (typeof fetchBookings === 'function' && bookedTickets.length === 0 && bookedHotels.length === 0) {
      fetchBookings();
    }
    if (typeof fetchFavoritePlaces === 'function') {
      fetchFavoritePlaces();
    }
    if (typeof fetchSupportedCountries === 'function') {
      fetchSupportedCountries();
    }
  }, [visible, fetchFavoritePlaces, fetchSupportedCountries]);

  // Sync live global city suggestions whenever user types or filters country in Step 1
  useEffect(() => {
    if (!visible || step !== 1) return undefined;
    let cancelled = false;
    const q = city.trim();
    const countryParam = selectedCountryFilter || undefined;
    if (!q && !countryParam) {
      Promise.resolve(searchGlobalCities('')).then((list) => {
        if (!cancelled && Array.isArray(list)) setCitySuggestions(list);
      });
      return () => {
        cancelled = true;
      };
    }

    const run = () => {
      Promise.resolve(
        countryParam ? searchGlobalCities(q, 20, countryParam) : searchGlobalCities(q)
      ).then((list) => {
        if (!cancelled && Array.isArray(list)) setCitySuggestions(list);
      });
    };

    if (import.meta.env.MODE === 'test') {
      run();
      return () => {
        cancelled = true;
      };
    }

    const timer = window.setTimeout(run, 240);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [city, selectedCountryFilter, visible, step, searchGlobalCities]);

  const displayedCities = citySuggestions.length > 0 ? citySuggestions : cities;

  const handleSelectGlobalCity = (item: GlobalCity) => {
    setCity(item.name);
    setCityCountry(item.country || 'International');
    if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
      setCityCoords({ lat: item.lat, lng: item.lng });
    } else {
      setCityCoords(null);
    }
    setSelectedSpots([]);
    setShowCityDropdown(false);
  };

  const toggleVibe = (id: string) => {
    setVibes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSpot = (spot: DiscoveredSpot) => {
    setSelectedSpots((prev) =>
      prev.some((s) => s.id === spot.id) ? prev.filter((s) => s.id !== spot.id) : [...prev, spot]
    );
  };

  const handleGoStep4 = () => {
    setStep(4);
    if (city.trim()) searchCitySpots(city.trim());
  };

  const matchedCityEntry = displayedCities.find(
    (c) => c.name.toLowerCase() === city.trim().toLowerCase()
  );
  const effectiveCityCountry = matchedCityEntry?.country || cityCountry || 'Worldwide';

  const bookingMatch = React.useMemo(
    () =>
      matchBookingsForTrip({
        city,
        startDate,
        daysCount,
        bookedTickets,
        bookedHotels,
      }),
    [city, startDate, daysCount, bookedTickets, bookedHotels]
  );

  // When a confirmed hotel booking matches the destination & dates, pre-fill Step 2 Stay
  useEffect(() => {
    if (!visible) return;
    if (bookingMatch.hotelBooking && includeMatchedHotel) {
      const matchedName = bookingMatch.hotelBooking.hotel?.name || '';
      if (matchedName) {
        setStayMode('hotel');
        setHotelName(matchedName);
        if (typeof bookingMatch.hotelBooking.hotel?.breakfastIncluded === 'boolean') {
          setHotelBreakfastIncluded(bookingMatch.hotelBooking.hotel.breakfastIncluded);
        }
      }
    }
  }, [visible, bookingMatch.hotelBooking?.id, includeMatchedHotel]);

  const handleBookFromWizard = (kind: 'FLIGHT' | 'HOTEL') => {
    setQuickBookKind(kind);
  };
  const resolvedStepCoords =
    cityCoords ||
    (matchedCityEntry &&
    Number.isFinite(Number(matchedCityEntry.lat)) &&
    Number.isFinite(Number(matchedCityEntry.lng))
      ? { lat: Number(matchedCityEntry.lat), lng: Number(matchedCityEntry.lng) }
      : null);

  const curatedSpotsForCity = React.useMemo(
    () => getWebCitySpotsCatalog(city, effectiveCityCountry, resolvedStepCoords, language),
    [city, effectiveCityCountry, resolvedStepCoords, language]
  );

  const mergedDisplaySpots: Array<DiscoveredSpot & { image?: string; gallery?: string[] }> = React.useMemo(() => {
    const merged: Array<DiscoveredSpot & { image?: string; gallery?: string[] }> = [];
    const seen = new Set<string>();
    const defaultImg = curatedSpotsForCity[0]?.image || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&q=80';
    for (const sp of spots || []) {
      const key = String(sp?.name || '').toLowerCase().trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push({
        ...sp,
        image: sp.image || defaultImg,
      });
    }
    for (const csp of curatedSpotsForCity) {
      const key = csp.name.toLowerCase().trim();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(csp);
    }
    return merged;
  }, [spots, curatedSpotsForCity]);

  const filteredStep4Spots = React.useMemo(() => {
    if (spotCategoryFilter === 'All') return mergedDisplaySpots;
    return mergedDisplaySpots.filter((sp) =>
      String(sp.category || '').toLowerCase().includes(spotCategoryFilter.toLowerCase())
    );
  }, [mergedDisplaySpots, spotCategoryFilter]);

  const hotelSuggestions = React.useMemo(() => {
    const allHotels = getCityHotelsCatalog(city, language);
    const q = hotelName.trim().toLowerCase();
    if (!q) return allHotels;
    const filtered = allHotels.filter(
      (h) => h.name.toLowerCase().includes(q) || h.area.toLowerCase().includes(q)
    );
    return filtered.length > 0 ? filtered : allHotels;
  }, [city, hotelName, language]);

  const handleGenerate = (overrideBreakfast?: boolean) => {
    if (isGuest) {
      setWizardError(
        isVi
          ? 'Vui lòng đăng nhập tài khoản để tạo và lưu lịch trình AI đa tác tử.'
          : 'Please sign in with an account to generate and save a Multi-Agent AI plan.'
      );
      return;
    }

    const resolvedBreakfast =
      typeof overrideBreakfast === 'boolean'
        ? overrideBreakfast
        : stayMode === 'skip'
        ? false
        : hotelBreakfastIncluded;

    if (stayMode !== 'skip' && resolvedBreakfast === null) {
      setBreakfastGateOpen(true);
      return;
    }

    const breakfastBool = Boolean(resolvedBreakfast);
    const cleanCity = city.trim() || 'Da Nang';
    const effectiveCityCoords =
      cityCoords ||
      (matchedCityEntry &&
      Number.isFinite(Number(matchedCityEntry.lat)) &&
      Number.isFinite(Number(matchedCityEntry.lng))
        ? { lat: Number(matchedCityEntry.lat), lng: Number(matchedCityEntry.lng) }
        : null);
    const effectiveCountry = matchedCityEntry?.country || cityCountry || 'Worldwide';

    const sanitizeSpot = (sp: DiscoveredSpot): DiscoveredSpot => {
      if (!effectiveCityCoords) return sp;
      const sLat = Number(sp.lat ?? sp.coordinates?.lat);
      const sLng = Number(sp.lng ?? sp.coordinates?.lng);
      if (
        Number.isFinite(sLat) &&
        Number.isFinite(sLng) &&
        !(sLat === 0 && sLng === 0) &&
        haversineKm(effectiveCityCoords.lat, effectiveCityCoords.lng, sLat, sLng) > 80
      ) {
        return {
          ...sp,
          lat: undefined,
          lng: undefined,
          coordinates: undefined,
        };
      }
      return sp;
    };

    const sanitizedSelected = selectedSpots.map(sanitizeSpot);
    const parsedAnchors = parseAnchorPointsText(anchorText, isVi);
    const linkedBookingsPayload = buildLinkedBookingsPayload({
      arrivalFlight: includeMatchedArrivalFlight ? bookingMatch.arrivalFlight : null,
      returnFlight: includeMatchedReturnFlight ? bookingMatch.returnFlight : null,
      hotelBooking: includeMatchedHotel ? bookingMatch.hotelBooking : null,
      hotelBreakfastIncluded: breakfastBool,
    });
    const matchedHotelLat = bookingMatch.hotelBooking?.hotel?.lat;
    const matchedHotelLng = bookingMatch.hotelBooking?.hotel?.lng;
    const stayInfo =
      (stayMode === 'hotel' || stayMode === 'airbnb') && hotelName.trim()
        ? {
            name: hotelName.trim(),
            type: stayMode,
            breakfastIncluded: breakfastBool,
            ...(typeof matchedHotelLat === 'number' ? { lat: matchedHotelLat } : {}),
            ...(typeof matchedHotelLng === 'number' ? { lng: matchedHotelLng } : {}),
          }
        : stayMode === 'hotel'
        ? { name: `${cleanCity} Hotel`, type: 'hotel', breakfastIncluded: breakfastBool }
        : stayMode === 'airbnb'
        ? { name: `${cleanCity} Airbnb`, type: 'airbnb', breakfastIncluded: breakfastBool }
        : stayMode === 'friends'
        ? { name: `${cleanCity} Friends Stay`, type: 'friends', breakfastIncluded: breakfastBool }
        : null;

    setWizardError(null);
    setBreakfastGateOpen(false);
    clearPlanBookingFlow();
    onClose();

    void launchAndSaveAiPlan({
      city: cleanCity,
      country: effectiveCountry,
      daysCount,
      startDate,
      tripName,
      budgetPerPerson,
      travelMode,
      travelersCount: travelMode === 'solo' ? 1 : Math.max(1, travelers),
      tripPace: pace,
      vibes: vibes.length > 0 ? vibes : ['Sights', 'Food'],
      stayInfo,
      hotelBreakfastIncluded: breakfastBool,
      ...(linkedBookingsPayload ? { linkedBookings: linkedBookingsPayload } : {}),
      selectedSpots: sanitizedSelected,
      anchorPoints: parsedAnchors,
      cityCoords: effectiveCityCoords,
      ...(preferencesNote.trim() ? { preferencesNote: preferencesNote.trim() } : {}),
      fallbackCatalogSpots: (spots || []).map(sanitizeSpot),
    }).then((created) => {
      if (created) {
        onCreated?.(created);
      }
    });
  };

  if (!visible) return null;

  return (
    <div
      data-testid="web-trip-wizard-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      {inRouter && (
        <RouterNavBridge
          onRegister={(fn) => {
            routerNavigateRef.current = fn;
          }}
        />
      )}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto nx-card p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B7A75]">
              {t('wizard.eyebrow')}
            </p>
            <h2 className="text-xl font-extrabold">{t('wizard.title')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#2A2D35] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isGuest && (
          <div
            data-testid="web-guest-login-notice"
            className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200"
          >
            {t('wizard.guestNotice')}
          </div>
        )}

        {wizardError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
            {wizardError}
          </div>
        )}

        {/* Step Indicator */}
        <div className="grid grid-cols-5 gap-1.5 text-[10px] font-extrabold">
          {[t('wizard.stepDest'), t('wizard.stepStay'), t('wizard.stepPace'), t('wizard.stepSpots'), t('wizard.stepLaunch')].map(
            (label, idx) => {
              const num = idx + 1;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => (num === 4 ? handleGoStep4() : setStep(num))}
                  className={`py-2 rounded-xl border transition ${
                    step === num
                      ? 'bg-[#0E1B2C] text-white border-[#0E1B2C] dark:bg-white dark:text-[#0E1B2C]'
                      : step > num
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 text-[#0B7A75] border-emerald-200'
                      : 'bg-[#F5F6F2] dark:bg-[#121316] text-slate-400 border-transparent'
                  }`}
                >
                  {label}
                </button>
              );
            }
          )}
        </div>

        {step === 1 && (
          <div className="space-y-3.5">
            <h3 className="text-sm font-black text-[#0E1B2C] dark:text-white">{t('wizard.whereHeading')}</h3>
            <div className="relative">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-xs font-bold flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#0B7A75]" /> {t('wizard.destLabel')}
                </label>
                {supportedCountries.length > 0 && (
                  <select
                    data-testid="web-country-filter-select"
                    value={selectedCountryFilter}
                    onChange={(e) => {
                      setSelectedCountryFilter(e.target.value);
                      setShowCityDropdown(true);
                    }}
                    className="h-7 px-2 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-[11px] font-bold"
                  >
                    <option value="">🌍 {t('wizard.allCountries')} ({supportedCountries.length})</option>
                    {supportedCountries.map((ct) => (
                      <option key={ct.code} value={ct.code}>
                        {ct.flag} {ct.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  data-testid="web-city-search-input"
                  value={city}
                  onFocus={() => setShowCityDropdown(true)}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setCityCountry('');
                    setCityCoords(null);
                    setShowCityDropdown(true);
                  }}
                  placeholder={t('wizard.searchCityPlaceholder')}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-sm font-bold"
                />
              </div>

              {(showCityDropdown || displayedCities.length > 0) && (
                <div className="mt-2 rounded-2xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#16181D] max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-[#262932]">
                  {isSearchingCities && (
                    <div className="px-3.5 py-2.5 text-xs text-slate-500">
                      {isVi ? 'Đang tìm điểm đến toàn cầu...' : 'Searching global destinations...'}
                    </div>
                  )}
                  {displayedCities.slice(0, 8).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`web-city-option-${c.name}`}
                      onClick={() => handleSelectGlobalCity(c)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-[#1E222B] flex items-center justify-between gap-2 transition"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span className="text-base">{c.flag || '🌍'}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">{c.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {[c.region, formatCountryDisplay(c.country || '', isVi)].filter(Boolean).join(', ')}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-[#0B7A75] shrink-0">
                        {Number.isFinite(c.lat) ? `${c.lat.toFixed(1)}, ${c.lng.toFixed(1)}` : isVi ? 'Toàn cầu' : 'Global'}
                      </span>
                    </button>
                  ))}
                  {city.trim().length >= 2 &&
                    !displayedCities.some(
                      (c) => c.name.toLowerCase() === city.trim().toLowerCase()
                    ) && (
                      <button
                        type="button"
                        data-testid="web-city-custom-option"
                        onClick={() =>
                          handleSelectGlobalCity({
                            id: `custom-${city.trim().toLowerCase()}`,
                            name: city.trim(),
                            country: 'Worldwide',
                            countryCode: 'GL',
                            flag: '🌍',
                            lat: Number.NaN,
                            lng: Number.NaN,
                          })
                        }
                        className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 flex items-center gap-2 text-xs font-extrabold text-[#0B7A75]"
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isVi
                            ? `Lên lịch trình cho “${city.trim()}” (Khám phá AI toàn cầu)`
                            : `Plan trip for “${city.trim()}” (Global AI Discovery)`}
                        </span>
                      </button>
                    )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#0B7A75]" /> {t('wizard.startDate')}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t('wizard.durationDays')}</label>
                <select
                  value={daysCount}
                  onChange={(e) => setDaysCount(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 10, 14].map((d) => (
                    <option key={d} value={d}>
                      {isVi ? `${d} ngày` : `${d} ${d === 1 ? 'Day' : 'Days'}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

              <div>
                <label className="block text-xs font-bold mb-1">{t('wizard.customTitle')}</label>
                <input
                  type="text"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  placeholder={t('wizard.customTitlePlaceholder')}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs"
                />
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B7A75]">
                    {t('wizard.trendingWorld')}
                  </span>
                  <span className="text-[10px] text-slate-400">{t('wizard.oneTapSelect')}</span>
                </div>
                <div
                  data-testid="web-wizard-trending-list"
                  className="flex gap-2 overflow-x-auto pb-1"
                >
                  {TRENDING_DESTINATIONS.map((td) => {
                    const active = city.toLowerCase() === td.name.toLowerCase();
                    return (
                      <button
                        key={td.id}
                        type="button"
                        data-testid={`web-wizard-trending-${td.name}`}
                        onClick={() =>
                          handleSelectGlobalCity({
                            id: td.id,
                            name: td.name,
                            country: td.country,
                            countryCode: td.countryCode,
                            flag: td.flag,
                            lat: td.lat,
                            lng: td.lng,
                          })
                        }
                        className={`shrink-0 w-36 rounded-xl border overflow-hidden text-left transition ${
                          active
                            ? 'border-[#0B7A75] ring-2 ring-[#0B7A75]/30'
                            : 'border-[#E3E6E0] dark:border-[#2A2D35] hover:border-[#0B7A75]/60'
                        }`}
                      >
                        <div className="h-14 w-full relative overflow-hidden bg-slate-200 dark:bg-slate-800">
                          <img
                            src={td.coverImage}
                            alt={td.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">
                            {td.flag} {td.countryCode}
                          </span>
                        </div>
                        <div className="p-2 bg-white dark:bg-[#16181D]">
                          <div className="text-[11px] font-extrabold truncate">
                            {isVi ? td.displayLabelVi || td.displayLabel : td.displayLabel}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {isVi ? td.taglineVi || td.tagline : td.tagline}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(bookingMatch.arrivalFlight || bookingMatch.returnFlight || bookingMatch.hotelBooking) && (
                <div
                  data-testid="web-wizard-matched-bookings"
                  className="rounded-2xl border border-[#0B7A75]/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B7A75] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                      {isVi
                        ? `Đã phát hiện đặt chỗ Nomadix cho ${city || 'chuyến đi'}`
                        : `Bookings Detected on Nomadix for ${city || 'Trip'}`}
                    </span>
                  </div>
                  {bookingMatch.arrivalFlight && (
                    <label className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#16181D] px-3 py-2 border border-[#E3E6E0] dark:border-[#2A2D35] text-xs cursor-pointer">
                      <div className="min-w-0 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={includeMatchedArrivalFlight}
                          onChange={(e) => setIncludeMatchedArrivalFlight(e.target.checked)}
                          className="accent-[#0B7A75]"
                        />
                        <Plane className="w-3.5 h-3.5 text-[#0B7A75] shrink-0" />
                        <div className="truncate">
                          <span className="font-extrabold">
                            {bookingMatch.arrivalFlight.flight?.airlineName} {bookingMatch.arrivalFlight.flight?.flightNumber}
                          </span>{' '}
                          <span className="text-slate-500">
                            ({bookingMatch.arrivalFlight.flight?.origin} → {bookingMatch.arrivalFlight.flight?.destination}) · {isVi ? 'Mã' : 'PNR'}{' '}
                            <strong className="font-mono">{bookingMatch.arrivalFlight.pnr}</strong>
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#0B7A75] shrink-0">
                        {isVi ? 'Điều chỉnh Ngày 1' : 'Adjusts Day 1'}
                      </span>
                    </label>
                  )}
                  {bookingMatch.returnFlight && (
                    <label className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#16181D] px-3 py-2 border border-[#E3E6E0] dark:border-[#2A2D35] text-xs cursor-pointer">
                      <div className="min-w-0 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={includeMatchedReturnFlight}
                          onChange={(e) => setIncludeMatchedReturnFlight(e.target.checked)}
                          className="accent-[#0B7A75]"
                        />
                        <Plane className="w-3.5 h-3.5 text-[#0E1B2C] dark:text-slate-300 shrink-0" />
                        <div className="truncate">
                          <span className="font-extrabold">
                            {isVi ? 'Chuyến về' : 'Return'} {bookingMatch.returnFlight.flight?.flightNumber}
                          </span>{' '}
                          <span className="text-slate-500">
                            ({bookingMatch.returnFlight.flight?.origin} → {bookingMatch.returnFlight.flight?.destination}) · {isVi ? 'Mã' : 'PNR'}{' '}
                            <strong className="font-mono">{bookingMatch.returnFlight.pnr}</strong>
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        {isVi ? 'Điều chỉnh Ngày cuối' : 'Adjusts Final Day'}
                      </span>
                    </label>
                  )}
                  {bookingMatch.hotelBooking && (
                    <label className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#16181D] px-3 py-2 border border-[#E3E6E0] dark:border-[#2A2D35] text-xs cursor-pointer">
                      <div className="min-w-0 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={includeMatchedHotel}
                          onChange={(e) => setIncludeMatchedHotel(e.target.checked)}
                          className="accent-[#0B7A75]"
                        />
                        <Building2 className="w-3.5 h-3.5 text-[#0B7A75] shrink-0" />
                        <div className="truncate">
                          <span className="font-extrabold">{bookingMatch.hotelBooking.hotel?.name}</span>{' '}
                          <span className="text-slate-500">
                            · {isVi ? 'Mã voucher' : 'Voucher'} <strong className="font-mono">{bookingMatch.hotelBooking.voucherCode}</strong>
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#0B7A75] shrink-0">
                        {isVi ? 'Điểm lưu trú chính' : 'Base Hub'}
                      </span>
                    </label>
                  )}
                </div>
              )}

              {(!bookingMatch.arrivalFlight || !bookingMatch.hotelBooking) && (
                <div
                  data-testid="web-wizard-booking-gaps"
                  className="rounded-2xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B7A75]">
                        {isVi ? 'Chuẩn bị chuyến đi' : 'Travel Readiness'}
                      </div>
                      <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white leading-snug">
                        {isVi
                          ? `Bạn đã đặt ${
                              !bookingMatch.arrivalFlight && !bookingMatch.hotelBooking
                                ? 'vé máy bay & khách sạn'
                                : !bookingMatch.arrivalFlight
                                ? 'vé máy bay'
                                : 'khách sạn'
                            } cho ${localizeCityName(city || '', language) || 'chuyến đi này'} chưa?`
                          : `Have you booked your ${
                              !bookingMatch.arrivalFlight && !bookingMatch.hotelBooking
                                ? 'flights & hotel'
                                : !bookingMatch.arrivalFlight
                                ? 'flight'
                                : 'hotel'
                            } for ${localizeCityName(city || '', language) || 'this trip'} yet?`}
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {isVi
                        ? 'Đặt ngay mà không rời khỏi kế hoạch'
                        : 'Book right here without leaving your plan'}
                    </span>
                  </div>

                  {!bookingMatch.arrivalFlight && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 dark:bg-[#1C1D21]/80 border border-[#E3E6E0] dark:border-[#2A2D35] px-2.5 py-1.5">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        {isVi
                          ? `Chặng bay · ${originAirport} → ${resolveCityIataCode(city)}`
                          : `Flight route · ${originAirport} → ${resolveCityIataCode(city)}`}
                      </span>
                      <select
                        aria-label={isVi ? 'Sân bay khởi hành' : 'Origin airport'}
                        data-testid="web-wizard-origin-select"
                        value={originAirport}
                        onChange={(e) => setOriginAirport(e.target.value)}
                        className="h-7 px-2 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-[11px] font-bold"
                      >
                        <option value="SGN">{isVi ? 'Từ SGN (TP. Hồ Chí Minh)' : 'From SGN (Ho Chi Minh)'}</option>
                        <option value="HAN">{isVi ? 'Từ HAN (Hà Nội)' : 'From HAN (Hanoi)'}</option>
                        <option value="DAD">{isVi ? 'Từ DAD (Đà Nẵng)' : 'From DAD (Da Nang)'}</option>
                        <option value="SIN">{isVi ? 'Từ SIN (Singapore)' : 'From SIN (Singapore)'}</option>
                        <option value="BKK">{isVi ? 'Từ BKK (Bangkok)' : 'From BKK (Bangkok)'}</option>
                      </select>
                    </div>
                  )}

                  <div
                    data-testid="web-wizard-readiness-actions-row"
                    className="grid grid-cols-2 gap-2 items-stretch"
                  >
                    {!bookingMatch.arrivalFlight && (
                      <button
                        type="button"
                        data-testid="web-wizard-book-flight-btn"
                        aria-label={
                          isVi
                            ? `Đặt vé bay từ ${originAirport} đến ${resolveCityIataCode(city)}`
                            : `Book flight from ${originAirport} to ${resolveCityIataCode(city)}`
                        }
                        onClick={() => handleBookFromWizard('FLIGHT')}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl bg-[#0E1B2C] hover:bg-[#192D46] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 min-w-0 ${
                          bookingMatch.hotelBooking ? 'col-span-2' : ''
                        }`}
                      >
                        <Plane className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                        <span className="leading-tight text-center break-words">
                          {isVi ? 'Đặt vé bay' : 'Book flight'}
                        </span>
                      </button>
                    )}
                    {!bookingMatch.hotelBooking && (
                      <button
                        type="button"
                        data-testid="web-wizard-book-hotel-btn"
                        aria-label={
                          isVi
                            ? `Đặt khách sạn tại ${localizeCityName(city || '', language) || 'điểm đến'}`
                            : `Book hotel in ${localizeCityName(city || '', language) || 'destination'}`
                        }
                        onClick={() => handleBookFromWizard('HOTEL')}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border border-[#0B7A75] bg-white dark:bg-[#1C1D21] text-[#0B7A75] hover:bg-emerald-50/50 dark:hover:bg-emerald-950/25 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 min-w-0 ${
                          bookingMatch.arrivalFlight ? 'col-span-2' : ''
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                        <span className="leading-tight text-center break-words">
                          {isVi ? 'Đặt khách sạn' : 'Book hotel'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                {
                  id: 'hotel' as const,
                  label: isVi ? 'Khách sạn' : 'Hotel',
                  sub: isVi ? 'Tìm khách sạn' : 'Search hotels',
                  Icon: Hotel,
                },
                {
                  id: 'airbnb' as const,
                  label: isVi ? 'Airbnb / Căn hộ' : 'Airbnb / Loft',
                  sub: isVi ? 'Căn hộ / Homestay' : 'Apartments',
                  Icon: Home,
                },
                {
                  id: 'friends' as const,
                  label: isVi ? 'Nhà bạn bè' : 'Friends',
                  sub: isVi ? 'Ở nhờ nhà người quen' : 'Private host',
                  Icon: Users,
                },
                {
                  id: 'skip' as const,
                  label: isVi ? 'Trung tâm TP' : 'City Center',
                  sub: isVi ? 'Chọn chỗ ở sau' : 'Skip stay for now',
                  Icon: Compass,
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`web-stay-option-${opt.id}`}
                  onClick={() => setStayMode(opt.id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    stayMode === opt.id
                      ? 'border-[#0B7A75] bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                  }`}
                >
                  <div className="text-xs font-extrabold flex items-center gap-1.5">
                    <opt.Icon className="w-3.5 h-3.5 text-[#0B7A75] shrink-0" />
                    <span>{opt.label}</span>
                  </div>
                  <div className="text-[10.5px] text-slate-500 mt-0.5">{opt.sub}</div>
                </button>
              ))}
            </div>
            {(stayMode === 'hotel' || stayMode === 'airbnb') && (
              <div className="space-y-2.5">
                <input
                  type="text"
                  data-testid="web-stay-name-input"
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  placeholder={
                    isVi
                      ? stayMode === 'airbnb'
                        ? `Tìm căn hộ hoặc khu vực tại ${city}...`
                        : `Tên khách sạn tại ${city} (vd: Settha Palace Hotel)`
                      : stayMode === 'airbnb'
                      ? `Search apartment or area in ${city}...`
                      : `Hotel name in ${city} (e.g. Settha Palace Hotel)`
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-sm font-semibold"
                />
                <div
                  data-testid="web-wizard-hotel-suggestions"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  {hotelSuggestions.map((ht) => {
                    const selected = hotelName.toLowerCase() === ht.name.toLowerCase();
                    return (
                      <button
                        key={ht.id}
                        type="button"
                        onClick={() => setHotelName(ht.name)}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          selected
                            ? 'border-[#0B7A75] bg-emerald-50/40 dark:bg-emerald-950/20'
                            : 'border-[#E3E6E0] dark:border-[#2A2D35] hover:border-[#0B7A75]/50'
                        }`}
                      >
                        <div className="text-xs font-extrabold truncate">{ht.name}</div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 mt-0.5">
                          <span>{ht.area} · {ht.tier}</span>
                          <span className="font-mono font-bold text-[#0B7A75]">
                            ★ {ht.rating}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {stayMode !== 'skip' && (
              <div className="rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] p-3.5 space-y-2">
                <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white">
                  {t('wizard.stayBreakfastQuestion')}
                </div>
                <p className="text-[11px] text-slate-500">
                  {t('wizard.stayBreakfastDesc')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="web-stay-breakfast-yes"
                    onClick={() => setHotelBreakfastIncluded(true)}
                    className={`py-2 px-3 rounded-lg border text-xs font-extrabold transition ${
                      hotelBreakfastIncluded === true
                        ? 'border-[#0B7A75] bg-[#0B7A75] text-white'
                        : 'border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21]'
                    }`}
                  >
                    {t('wizard.breakfastYes')}
                  </button>
                  <button
                    type="button"
                    data-testid="web-stay-breakfast-no"
                    onClick={() => setHotelBreakfastIncluded(false)}
                    className={`py-2 px-3 rounded-lg border text-xs font-extrabold transition ${
                      hotelBreakfastIncluded === false
                        ? 'border-[#0B7A75] bg-[#0B7A75] text-white'
                        : 'border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21]'
                    }`}
                  >
                    {t('wizard.breakfastNo')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1.5 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#0B7A75]" /> {t('wizard.travelStyle')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['solo', 'group'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setTravelMode(m);
                        if (m === 'solo') setTravelers(1);
                        else if (travelers < 2) setTravelers(2);
                      }}
                      className={`py-2 rounded-xl border text-xs font-extrabold capitalize ${
                        travelMode === m
                          ? 'border-[#0B7A75] bg-emerald-50/50 dark:bg-emerald-950/30 text-[#0B7A75]'
                          : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                      }`}
                    >
                      {m === 'solo' ? t('wizard.solo') : t('wizard.group')}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-[#0B7A75]" /> {t('wizard.budgetPerPerson')}
                </label>
                <input
                  type="number"
                  min={500000}
                  step={500000}
                  value={budgetPerPerson}
                  onChange={(e) => setBudgetPerPerson(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-2 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-[#0B7A75]" /> {t('wizard.tripPace')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['RELAXED', 'BALANCED', 'PACKED'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPace(p)}
                    className={`p-2.5 rounded-xl border text-center text-xs font-extrabold ${
                      pace === p
                        ? 'border-[#0B7A75] bg-emerald-50/50 dark:bg-emerald-950/30 text-[#0B7A75]'
                        : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                    }`}
                  >
                    {isVi ? PACE_LABELS[p].vi : PACE_LABELS[p].en}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-2">{t('wizard.vibesLabel')}</label>
              <div className="flex flex-wrap gap-1.5">
                {VIBE_OPTIONS.map((v) => {
                  const active = vibes.includes(v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      data-testid={`web-vibe-chip-${v.id}`}
                      onClick={() => toggleVibe(v.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                        active
                          ? 'bg-[#0E1B2C] text-white border-[#0E1B2C] dark:bg-white dark:text-[#0E1B2C]'
                          : 'bg-[#F5F6F2] dark:bg-[#121316] border-[#E3E6E0] dark:border-[#2A2D35] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isVi ? v.labelVi : v.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">{t('wizard.travelers')}</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={travelers}
                  onChange={(e) => setTravelers(Math.max(1, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t('wizard.anchorsLabel')}</label>
                <input
                  type="text"
                  value={anchorText}
                  onChange={(e) => setAnchorText(e.target.value)}
                  placeholder={t('wizard.anchorsPlaceholder')}
                  className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {t('wizard.constraintsLabel')}
              </label>
              <input
                type="text"
                data-testid="web-wizard-preferences-input"
                value={preferencesNote}
                onChange={(e) => setPreferencesNote(e.target.value)}
                placeholder={t('wizard.constraintsPlaceholder')}
                className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            {favoritePlaces && favoritePlaces.length > 0 && (
              <div
                data-testid="web-wizard-saved-spots-section"
                className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-3 space-y-2"
              >
                <div className="text-[11px] font-extrabold text-rose-700 dark:text-rose-300">
                  {t('wizard.savedFromExplore')}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {favoritePlaces.map((fp) => {
                    const picked = selectedSpots.some((s) => s.id === fp.id);
                    return (
                      <button
                        key={fp.id || fp.placeKey}
                        type="button"
                        onClick={() =>
                          toggleSpot({
                            id: fp.id,
                            name: fp.name,
                            city: fp.city,
                            country: fp.country,
                            category: fp.category || 'Saved',
                            rating: fp.rating || 4.8,
                            address: fp.address,
                            lat: fp.lat,
                            lng: fp.lng,
                            image: fp.imageUrl || fp.image || null,
                          })
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                          picked
                            ? 'bg-[#0B7A75] text-white border-[#0B7A75]'
                            : 'bg-white dark:bg-[#1C1D21] text-[#0E1B2C] dark:text-white border-[#E3E6E0] dark:border-[#2A2D35]'
                        }`}
                      >
                        ♥ {fp.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                {isVi ? (
                  <>
                    Chạm vào các điểm nổi bật ở <strong>{city}</strong> để ghim làm điểm phải đi (đã chọn {selectedSpots.length}).
                  </>
                ) : (
                  <>
                    Tap highlights in <strong>{city}</strong> to pin them as must-include stops ({selectedSpots.length} picked).
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-1">
                {SPOT_CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSpotCategoryFilter(cat.id)}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold border transition ${
                      spotCategoryFilter === cat.id
                        ? 'bg-[#0E1B2C] text-white border-[#0E1B2C] dark:bg-white dark:text-[#0E1B2C]'
                        : 'bg-[#F5F6F2] dark:bg-[#121316] border-[#E3E6E0] dark:border-[#2A2D35] text-slate-500'
                    }`}
                  >
                    {isVi ? cat.labelVi : cat.labelEn}
                  </button>
                ))}
              </div>
            </div>
            {isLoadingSpots ? (
              <div className="py-6 text-center text-xs text-slate-500">
                {isVi ? `Đang tìm địa điểm thực tế tại ${city}...` : `Discovering real places in ${city}...`}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {filteredStep4Spots.map((spot) => {
                  const picked = selectedSpots.some((s) => s.id === spot.id);
                  return (
                    <div
                      key={spot.id}
                      className={`rounded-xl border overflow-hidden transition flex flex-col ${
                        picked
                          ? 'border-[#0B7A75] ring-2 ring-[#0B7A75]/25 bg-emerald-50/30 dark:bg-emerald-950/20'
                          : 'border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#16181D]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSpot(spot)}
                        className="text-left flex-1 flex flex-col"
                      >
                        <div className="relative h-24 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <img
                            data-testid="web-wizard-spot-image"
                            src={spot.image || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&q=80'}
                            alt={spot.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold">
                            {localizeSpotCategory(spot.category, isVi)}
                          </span>
                          {spot.rating && (
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/65 text-amber-300 text-[10px] font-mono font-bold">
                              ★ {spot.rating}
                            </span>
                          )}
                        </div>
                        <div className="p-2.5 flex items-center justify-between gap-2 w-full">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold truncate">{spot.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {spot.address || city}
                            </div>
                          </div>
                          {picked && <Check className="w-4 h-4 text-[#0B7A75] shrink-0" />}
                        </div>
                      </button>
                      {'gallery' in spot && Array.isArray(spot.gallery) && spot.gallery.length > 0 && (
                        <div className="px-2.5 pb-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setGallerySpot(spot as WebCuratedSpot)}
                            className="text-[10px] font-bold text-[#0B7A75] inline-flex items-center gap-1 hover:underline"
                          >
                            <Images className="w-3 h-3" />{' '}
                            {isVi ? `Thư viện ảnh (${spot.gallery.length})` : `Gallery (${spot.gallery.length})`}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {gallerySpot && (
              <div className="rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>
                    {gallerySpot.name} · {isVi ? 'Xem trước hình ảnh' : 'Photo Preview'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGallerySpot(null)}
                    className="text-[11px] text-slate-500 hover:text-[#0E1B2C]"
                  >
                    {isVi ? 'Đóng' : 'Close'}
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {gallerySpot.gallery.map((gUrl, idx) => (
                    <img
                      key={idx}
                      src={gUrl}
                      alt=""
                      className="h-14 w-full rounded-lg object-cover"
                    />
                  ))}
                </div>
              </div>
            )}
            {stayMode !== 'skip' && (
              <div className="rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] p-3.5 space-y-2">
                <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white">
                  {t('wizard.stayBreakfastQuestion')}
                </div>
                <p className="text-[11px] text-slate-500">
                  {t('wizard.stayBreakfastDesc')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="web-stay-breakfast-yes"
                    onClick={() => setHotelBreakfastIncluded(true)}
                    className={`py-2 px-3 rounded-lg border text-xs font-extrabold transition ${
                      hotelBreakfastIncluded === true
                        ? 'border-[#0B7A75] bg-[#0B7A75] text-white'
                        : 'border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21]'
                    }`}
                  >
                    {t('wizard.breakfastYes')}
                  </button>
                  <button
                    type="button"
                    data-testid="web-stay-breakfast-no"
                    onClick={() => setHotelBreakfastIncluded(false)}
                    className={`py-2 px-3 rounded-lg border text-xs font-extrabold transition ${
                      hotelBreakfastIncluded === false
                        ? 'border-[#0B7A75] bg-[#0B7A75] text-white'
                        : 'border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21]'
                    }`}
                  >
                    {t('wizard.breakfastNo')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3">
            <div
              data-testid="web-wizard-boarding-preview"
              className="rounded-2xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] overflow-hidden"
            >
              <div className="bg-[#0E1B2C] text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <Ticket className="w-4 h-4 text-[#34D399]" />
                  <span>{t('wizard.boardingHeader')}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white/15 font-mono text-[10px] font-bold">
                  {isVi ? `${daysCount}N · ${PACE_LABELS[pace].vi}` : `${daysCount}D · ${pace}`}
                </span>
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {isVi ? 'Tên chuyến đi' : 'Trip Title'}
                    </div>
                    <div className="font-extrabold text-sm">
                      {tripName || (isVi ? `Chuyến đi AI ${city} ${daysCount} ngày` : `${city} ${daysCount}-Day AI Trip`)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {isVi ? 'Điểm đến' : 'Destination'}
                    </div>
                    <div className="font-extrabold text-sm text-[#0B7A75]">
                      {city} · {formatCountryDisplay(effectiveCityCountry, isVi)}
                    </div>
                  </div>
                </div>
                <div className="border-t border-dashed border-[#E3E6E0] dark:border-[#2A2D35] pt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <span className="block text-slate-400 text-[10px]">{isVi ? 'Khởi hành' : 'Depart'}</span>
                    <strong>{startDate}</strong>
                  </div>
                  <div>
                    <span className="block text-slate-400 text-[10px]">{isVi ? 'Hành khách' : 'Travelers'}</span>
                    <strong>
                      {travelMode === 'solo' ? 1 : travelers} (
                      {travelMode === 'solo' ? (isVi ? 'Một mình' : 'solo') : isVi ? 'Nhóm' : 'group'})
                    </strong>
                  </div>
                  <div>
                    <span className="block text-slate-400 text-[10px]">{isVi ? 'Điểm lưu trú chính' : 'Base Hub'}</span>
                    <strong>
                      {(stayMode === 'hotel' || stayMode === 'airbnb') && hotelName
                        ? hotelName
                        : isVi
                        ? `Trung tâm ${city}`
                        : `${city} City Center`}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-slate-400 text-[10px]">{isVi ? 'Điểm phải đi' : 'Must-Include'}</span>
                    <strong>
                      {isVi
                        ? `${selectedSpots.length} điểm · ${
                            vibes
                              .slice(0, 2)
                              .map((id) => VIBE_OPTIONS.find((v) => v.id === id)?.labelVi || id)
                              .join(', ') || 'Tất cả'
                          }`
                        : `${selectedSpots.length} spots · ${vibes.slice(0, 2).join(', ') || 'All'}`}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#0B7A75]" /> {t('wizard.coPlannerRole')}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C] text-[10.5px] font-extrabold">
                  {t('wizard.roleUser')}
                </span>
              </div>
              <input
                type="email"
                value={companionEmail}
                onChange={(e) => setCompanionEmail(e.target.value)}
                placeholder={
                  isVi
                    ? 'Email bạn đồng hành (tùy chọn · vai trò Thành viên)'
                    : `Optional co-traveler email (added as ${companionRole})`
                }
                className="w-full h-9 px-3 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[#E3E6E0] dark:border-[#2A2D35]">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((s) => s - 1) : onClose())}
            className="px-4 h-10 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-bold"
          >
            {step > 1 ? t('wizard.back') : t('wizard.cancel')}
          </button>
          {step < 5 ? (
            <button
              type="button"
              data-testid="web-wizard-next-btn"
              onClick={() => (step === 3 ? handleGoStep4() : setStep((s) => s + 1))}
              className="px-5 h-10 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold"
            >
              {t('wizard.nextStep')}
            </button>
          ) : (
            <button
              type="button"
              data-testid="web-wizard-generate-btn"
              onClick={() => handleGenerate()}
              className="px-5 h-10 rounded-xl bg-[#0B7A75] hover:bg-[#096460] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t('wizard.generateCta')}</span>
            </button>
          )}
        </div>

        {breakfastGateOpen && (
          <div
            data-testid="web-hotel-breakfast-gate-modal"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
            onClick={() => setBreakfastGateOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm nx-card p-5 space-y-3"
            >
              <h3 className="text-sm font-extrabold">
                {isVi
                  ? `${hotelName.trim() || `Chỗ ở của bạn tại ${city}`} có kèm bữa sáng không?`
                  : `Does ${hotelName.trim() || `your stay in ${city}`} provide breakfast?`}
              </h3>
              <p className="text-xs text-slate-500">
                {isVi
                  ? 'Hãy cho AI biết để lịch trình xếp Bữa sáng tại khách sạn (07:30) hoặc quán ăn sáng địa phương, cùng Bữa trưa & Bữa tối mỗi ngày.'
                  : 'Let AI know so we schedule either Breakfast at your hotel (07:30) or a local morning dining stop, plus Lunch & Dinner every day.'}
              </p>
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  data-testid="web-gate-breakfast-yes"
                  onClick={() => {
                    setHotelBreakfastIncluded(true);
                    setBreakfastGateOpen(false);
                    handleGenerate(true);
                  }}
                  className="w-full h-10 rounded-xl bg-[#0B7A75] text-white text-xs font-extrabold"
                >
                  {isVi ? 'Có — Khách sạn đã bao gồm bữa sáng' : 'Yes — Breakfast included at hotel'}
                </button>
                <button
                  type="button"
                  data-testid="web-gate-breakfast-no"
                  onClick={() => {
                    setHotelBreakfastIncluded(false);
                    setBreakfastGateOpen(false);
                    handleGenerate(false);
                  }}
                  className="w-full h-10 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-extrabold"
                >
                  {isVi
                    ? 'Không — Gợi ý quán ăn sáng địa phương (3 bữa ngoài)'
                    : 'No — Find local breakfast places (3 meals out)'}
                </button>
              </div>
            </div>
          </div>
        )}

        <InPlanQuickBookModal
          visible={Boolean(quickBookKind)}
          initialKind={quickBookKind || 'HOTEL'}
          destinationCity={city.trim() || 'Da Nang'}
          countryCode={matchedCityEntry?.countryCode}
          lat={resolvedStepCoords?.lat}
          lng={resolvedStepCoords?.lng}
          originIata={originAirport || 'SGN'}
          startDate={startDate}
          endDate={computeTripEndDate(startDate, daysCount)}
          passengers={travelMode === 'solo' ? 1 : Math.max(1, travelers)}
          wizardDraft={{
            city: city.trim() || 'Da Nang',
            cityCountry: effectiveCityCountry,
            cityCoords,
            tripName,
            startDate,
            daysCount,
            stayMode,
            hotelName,
            hotelBreakfastIncluded,
            pace,
            travelMode,
            travelers,
            budgetPerPerson,
            vibes,
            originAirport,
          }}
          onClose={() => setQuickBookKind(null)}
          onBookedFlight={() => {
            setIncludeMatchedArrivalFlight(true);
            setQuickBookKind(null);
          }}
          onBookedHotel={(booked) => {
            setStayMode('hotel');
            setHotelName(booked.hotel.name);
            setIncludeMatchedHotel(true);
            if (typeof booked.hotel.breakfastIncluded === 'boolean') {
              setHotelBreakfastIncluded(booked.hotel.breakfastIncluded);
            }
            setQuickBookKind(null);
          }}
        />
      </div>
    </div>
  );
}
