import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeStore } from '../../stores/theme.store';
import { usePlacesStore } from '../../stores/places.store';
import { useBookingStore } from '../../stores/booking.store';
import { useT, translateCategoryBadge, localizeCityName } from '../../stores/language.store';
import {
  buildLinkedBookingsPayload,
  computeTripEndDate,
  matchBookingsForTrip,
  resolveCityIataCode,
} from '../../utils/tripBookings.util';
import { MOCK_COUNTRIES, MOCK_CITIES, MOCK_SPOTS_BY_CITY, getCitySpotsCatalog, getSpotGalleryImages } from '../../data/mockPlanData';
import LucideIcon from '../common/LucideIcon';
import InPlanQuickBookModal from './InPlanQuickBookModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const INTEREST_TAGS = [
  { id: 'beaches', label: '🏖️ Beaches & Nature', labelVi: '🏖️ Biển & Thiên nhiên', testId: 'pref-chip-beaches' },
  { id: 'food', label: '🍜 Local Food & Dining', labelVi: '🍜 Ẩm thực địa phương', testId: 'pref-chip-food' },
  { id: 'culture', label: '🏛️ Culture & Landmarks', labelVi: '🏛️ Văn hóa & Danh thắng', testId: 'pref-chip-culture' },
  { id: 'adventure', label: '🏄 Adventure & Sports', labelVi: '🏄 Phiêu lưu & Thể thao', testId: 'pref-chip-adventure' },
  { id: 'nightlife', label: '🛍️ Shopping & Nightlife', labelVi: '🛍️ Mua sắm & Về đêm', testId: 'pref-chip-nightlife' },
  { id: 'cafes', label: '☕ Cafes & Chill', labelVi: '☕ Cà phê & Thư giãn', testId: 'pref-chip-cafes' },
];

export default function AccordionTripWizardModal({
  visible = false,
  inline = false,
  startDate = null,
  onClose,
  onComplete,
}) {
  const { t, language } = useT();
  const isVi = language === 'vi';
  const wizardCatLabel = (raw) => (isVi ? translateCategoryBadge(raw, t) : raw);
  const normalizedInitialStartDate = startDate ? String(startDate).slice(0, 10) : null;
  const { mode, colors: themeColors } = useThemeStore();
  const isDark = mode === 'dark';
  const styles = useMemo(() => getStyles(themeColors, isDark), [themeColors, isDark]);
  const rawBookedTickets = useBookingStore((s) => s?.bookedTickets);
  const rawBookedHotels = useBookingStore((s) => s?.bookedHotels);
  const bookedTickets = Array.isArray(rawBookedTickets) ? rawBookedTickets : [];
  const bookedHotels = Array.isArray(rawBookedHotels) ? rawBookedHotels : [];
  const startBookingFromPlan = useBookingStore((s) => s?.startBookingFromPlan);
  const fetchBookings = useBookingStore((s) => s?.fetchBookings);
  const clearPlanBookingFlow = useBookingStore((s) => s?.clearPlanBookingFlow);
  const [originAirport, setOriginAirport] = useState('SGN');
  const [includeMatchedBookings, setIncludeMatchedBookings] = useState(true);
  const [quickBookKind, setQuickBookKind] = useState(null);

  // Current Active Step:
  // 1 = Where, 2 = When, 3 = Preferences, 4 = Spots, 5 = Stay, 6 = Invite
  const [currentStep, setCurrentStep] = useState(1);

  // Form State
  const [selectedCountryCode, setSelectedCountryCode] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [tripTitle, setTripTitle] = useState('');
  const [selectedCity, setSelectedCity] = useState(MOCK_CITIES[0]); // Default Đà Nẵng
  const [dateMode, setDateMode] = useState('flexible'); // 'flexible' | 'specific'
  const [daysCount, setDaysCount] = useState(3);
  const [selectedInterests, setSelectedInterests] = useState(new Set(['beaches', 'culture']));
  const [spotsViewMode, setSpotsViewMode] = useState('grid'); // 'grid' | 'map'
  const [selectedSpots, setSelectedSpots] = useState(new Set(['spot-my-khe', 'spot-dragon-bridge']));
  const [stayType, setStayType] = useState('hotel'); // 'hotel' | 'airbnb' | 'friends' | 'skip'
  const [detailSpot, setDetailSpot] = useState(null); // Spot Detail Modal (OpenTripMap Data)
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const handleOpenSpotDetail = (spot) => {
    setActivePhotoIdx(0);
    setDetailSpot(spot);
  };
  const [inviteRole] = useState('USER'); // Canonical collaborator role: USER (OWNER is creator)
  const [inviteCopied, setInviteCopied] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [assignedHotel, setAssignedHotel] = useState(null);
  const [hotelSearchQuery, setHotelSearchQuery] = useState('');
  const [hotelBreakfastIncluded, setHotelBreakfastIncluded] = useState(null);
  const [breakfastGateVisible, setBreakfastGateVisible] = useState(false);
  const [travelMode, setTravelMode] = useState('solo'); // 'solo' | 'group'
  const [travelersCount, setTravelersCount] = useState(1);
  const [budgetPerPerson, setBudgetPerPerson] = useState('2000000');
  const [tripPace, setTripPace] = useState('BALANCED'); // 'RELAXED' | 'BALANCED' | 'PACKED'
  const [anchorInput, setAnchorInput] = useState('');
  const [preferencesNote, setPreferencesNote] = useState('');

  const parseAnchorPointsText = (rawText) => {
    if (!rawText || !String(rawText).trim()) return [];
    return String(rawText)
      .split(/[,;\n]+/)
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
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
          title: cleanedTitle || 'Fixed Anchor',
          dayNumber,
          time: normalizedTime,
          durationMinutes: 60,
        };
      })
      .filter(Boolean);
  };

  const toggleCategoryExpand = (catId) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) {
        next.delete(catId);
      } else {
        next.add(catId);
      }
      return next;
    });
  };

  // Filtered Cities for Search & Country Selection
  const filteredTrending = useMemo(() => {
    let list = MOCK_CITIES;
    if (selectedCountryCode && selectedCountryCode !== 'ALL') {
      list = list.filter((c) => c.code === selectedCountryCode);
    }
    if (searchQuery.trim()) {
      const normText = (v) =>
        String(v || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[\u0110\u0111]/g, 'd')
          .toLowerCase()
          .trim();
      const q = normText(searchQuery);
      list = list.filter((c) => {
        const aliasHit = Array.isArray(c.aliases) && c.aliases.some((a) => normText(a).includes(q));
        return (
          aliasHit ||
          normText(c.name).includes(q) ||
          normText(c.country).includes(q)
        );
      });
    }
    return list;
  }, [searchQuery, selectedCountryCode]);

  const placesStore = usePlacesStore();
  const fetchPlaces = placesStore?.fetchPlaces;
  const searchGlobalCities = placesStore?.searchGlobalCities;
  const fetchSupportedCountries = placesStore?.fetchSupportedCountries;
  const fetchFavoritePlaces = placesStore?.fetchFavoritePlaces;
  const supportedCountries = placesStore?.supportedCountries || [];
  const apiPlaces = placesStore?.places || [];
  const favoritePlaces = placesStore?.favoritePlaces || [];
  const [liveGlobalCities, setLiveGlobalCities] = useState([]);
  const [isLoadingGlobalCities, setIsLoadingGlobalCities] = useState(false);

  const countryFilterOptions = React.useMemo(() => {
    const merged = [...MOCK_COUNTRIES];
    const seen = new Set(merged.map((c) => String(c.code || '').toUpperCase()));
    for (const sc of supportedCountries) {
      const code = String(sc?.code || '').toUpperCase();
      if (!code || seen.has(code)) continue;
      seen.add(code);
      merged.push({
        id: code,
        code,
        name: sc.name || code,
        flag: sc.flag || '🌍',
      });
    }
    return merged;
  }, [supportedCountries]);

  React.useEffect(() => {
    if (visible && typeof fetchFavoritePlaces === 'function') {
      try {
        const res = fetchFavoritePlaces();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
    }
    if (visible && typeof fetchSupportedCountries === 'function') {
      try {
        const res = fetchSupportedCountries();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
    }
  }, [visible, fetchFavoritePlaces, fetchSupportedCountries]);

  // Live worldwide city autocomplete (supports 135k+ cities & country filtering globally)
  React.useEffect(() => {
    const q = searchQuery.trim();
    const hasCountry = Boolean(selectedCountryCode && selectedCountryCode !== 'ALL');
    if (!visible || currentStep !== 1 || (q.length < 2 && !hasCountry) || typeof searchGlobalCities !== 'function') {
      setLiveGlobalCities([]);
      setIsLoadingGlobalCities(false);
      return undefined;
    }

    let cancelled = false;
    const executeSearch = () => {
      setIsLoadingGlobalCities(true);
      Promise.resolve(
        hasCountry
          ? searchGlobalCities(q, 24, { country: selectedCountryCode })
          : searchGlobalCities(q)
      )
        .then((list) => {
          if (!cancelled) {
            setLiveGlobalCities(Array.isArray(list) ? list : []);
          }
        })
        .catch(() => {
          if (!cancelled) setLiveGlobalCities([]);
        })
        .finally(() => {
          if (!cancelled) setIsLoadingGlobalCities(false);
        });
    };

    if (process.env.NODE_ENV === 'test') {
      executeSearch();
      return () => {
        cancelled = true;
      };
    }

    const timer = setTimeout(executeSearch, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCountryCode, visible, currentStep, searchGlobalCities]);

  // Automatically fetch real OpenTripMap places whenever selectedCity changes or on mount
  React.useEffect(() => {
    if (selectedCity?.name && typeof fetchPlaces === 'function') {
      try {
        const p = fetchPlaces(selectedCity.name);
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      } catch {
        // Fallback
      }
    }
  }, [selectedCity?.name, fetchPlaces]);

  // City Spots Data (Merges offline catalog with live OpenTripMap API places)
  const cityData = useMemo(() => {
    const selectedCoords =
      Number.isFinite(Number(selectedCity?.lat)) && Number.isFinite(Number(selectedCity?.lng))
        ? { lat: Number(selectedCity.lat), lng: Number(selectedCity.lng) }
        : null;
    const baseData =
      MOCK_SPOTS_BY_CITY[selectedCity?.name] ||
      getCitySpotsCatalog(selectedCity?.name, selectedCity?.country, selectedCoords);

    const normFavCity = (val) =>
      String(val || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u0110\u0111]/g, 'd')
        .toLowerCase()
        .trim();
    const selCityKey = normFavCity(selectedCity?.name);
    const matchingFavSpots = (favoritePlaces || [])
      .filter((fp) => {
        const fpCity = normFavCity(fp?.city);
        return !fpCity || !selCityKey || fpCity.includes(selCityKey) || selCityKey.includes(fpCity);
      })
      .map((fp) => ({
        id: fp.id || `fav-${normFavCity(fp.name)}`,
        testId: `spot-card-${fp.id || normFavCity(fp.name)}`,
        name: fp.name,
        subtitle: `${fp.city || selectedCity?.name} • ${isVi ? 'Đã lưu từ Khám phá' : 'Saved from Explore'}`,
        category: fp.category || 'Saved',
        rating: fp.rating || 4.8,
        duration: 1.5,
        lat: typeof fp.lat === 'number' ? fp.lat : Number(fp.lat) || selectedCity?.lat || 16.06,
        lng: typeof fp.lng === 'number' ? fp.lng : Number(fp.lng) || selectedCity?.lng || 108.22,
        address: fp.address || fp.city || selectedCity?.name,
        description:
          fp.description ||
          (isVi
            ? `${fp.name} được lưu từ mục Khám phá.`
            : `${fp.name} saved from Explore Locate.`),
        image: fp.imageUrl || fp.image || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
      }));

    if ((!apiPlaces || apiPlaces.length === 0) && matchingFavSpots.length === 0) {
      return baseData;
    }

    if (!apiPlaces || apiPlaces.length === 0) {
      return {
        ...baseData,
        categories: [
          {
            id: 'saved-from-explore',
            name: isVi ? 'Đã lưu từ Khám phá' : 'Saved from Explore',
            count: matchingFavSpots.length,
            spots: matchingFavSpots,
          },
          ...(baseData?.categories || []),
        ],
      };
    }

    const normSpotName = (v) =>
      String(v || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u0110\u0111]/g, 'd')
        .toLowerCase()
        .replace(/\([^)]*\)/g, '')
        .trim();

    // Live /places/search API results always take top priority (matching Web TripWizardModal)
    const apiLandmarks = [];
    const apiCulture = [];
    const apiBeaches = [];
    const apiDining = [];
    const seenApiIds = new Set();
    const seenApiNames = new Set();

    const catalogNameSet = new Set(
      baseData?.categories?.flatMap((c) => c.spots).map((s) => normSpotName(s.name)).filter(Boolean) || []
    );

    apiPlaces.forEach((p) => {
      if (!p) return;
      const pname = normSpotName(p.name);
      if ((p.id && seenApiIds.has(p.id)) || (pname && seenApiNames.has(pname))) return;
      // Preserve rich curated offline card when an incoming stub place lacks photo & description metadata
      if (!p.image && !p.preview && !p.description && pname && catalogNameSet.has(pname)) {
        return;
      }
      if (p.id) seenApiIds.add(p.id);
      if (pname) seenApiNames.add(pname);
      const spotObj = {
        id: p.id,
        testId: `spot-card-${p.id}`,
        name: p.name,
        subtitle: p.address || `${p.city || selectedCity?.name} • OpenTripMap`,
        rating: p.rating || 4.8,
        duration: p.suggestedDuration ? parseFloat(p.suggestedDuration) : 1.5,
        lat: p.lat ?? selectedCity?.lat,
        lng: p.lng ?? selectedCity?.lng,
        address: p.address || `${selectedCity?.name}`,
        description:
          p.description ||
          (isVi
            ? `${p.name} là điểm tham quan nổi bật tại ${selectedCity?.name}.`
            : `${p.name} is a premier attraction in ${selectedCity?.name}.`),
        rate: p.rate || 3,
        kinds: p.kinds || p.category || 'landmark',
        image: p.image || p.preview || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
      };

      const catLower = (p.category || '').toLowerCase();
      if (catLower.includes('beach') || catLower.includes('nature')) {
        apiBeaches.push(spotObj);
      } else if (catLower.includes('food') || catLower.includes('dining') || catLower.includes('market')) {
        apiDining.push(spotObj);
      } else if (
        catLower.includes('cultur') ||
        catLower.includes('theatre') ||
        catLower.includes('museum') ||
        catLower.includes('religion')
      ) {
        apiCulture.push(spotObj);
      } else {
        apiLandmarks.push(spotObj);
      }
    });

    const categories = (baseData.categories || []).map((cat) => {
      let extra = [];
      if (cat.id === 'beaches' || cat.id === 'nature') extra = apiBeaches;
      else if (cat.id === 'landmarks') extra = [...apiLandmarks, ...apiCulture];
      else if (cat.id === 'dining') extra = apiDining;
      else if (cat.id === 'culture') extra = apiCulture;

      // Filter out offline catalog duplicates that were already supplied by live /places/search API
      const dedupedCatalogSpots = cat.spots.filter((spot) => {
        const sname = normSpotName(spot?.name);
        return !(spot?.id && seenApiIds.has(spot.id)) && !(sname && seenApiNames.has(sname));
      });

      // Place real API places at the top of category so they are immediately visible on spot cards
      const mergedSpots = [...extra, ...dedupedCatalogSpots];
      return {
        ...cat,
        spots: mergedSpots,
        count: mergedSpots.length,
      };
    });

    const categoryIds = new Set(categories.map((c) => c.id));
    if (!categoryIds.has('dining') && apiDining.length > 0) {
      categories.push({
        id: 'dining',
        name: isVi ? 'Ẩm thực & Đường phố' : 'Dining & Street Food',
        count: apiDining.length,
        spots: apiDining,
      });
    }
    if (!categoryIds.has('nature') && !categoryIds.has('beaches') && apiBeaches.length > 0) {
      categories.push({
        id: 'nature',
        name: isVi ? 'Công viên & Thiên nhiên' : 'Parks & Nature',
        count: apiBeaches.length,
        spots: apiBeaches,
      });
    }

    const finalCategories = matchingFavSpots.length > 0
      ? [
          {
            id: 'saved-from-explore',
            name: isVi ? 'Đã lưu từ Khám phá' : 'Saved from Explore',
            count: matchingFavSpots.length,
            spots: matchingFavSpots,
          },
          ...categories,
        ]
      : categories;

    return {
      ...baseData,
      categories: finalCategories,
    };
  }, [selectedCity, apiPlaces, favoritePlaces, isVi]);

  // Synchronize assigned hotel with selected destination OR matched confirmed hotel booking
  const effectiveMatchStartDate = normalizedInitialStartDate || null;
  const bookingMatch = useMemo(
    () =>
      matchBookingsForTrip({
        city: selectedCity?.name || '',
        startDate: effectiveMatchStartDate,
        daysCount,
        bookedTickets,
        bookedHotels,
      }),
    [selectedCity?.name, effectiveMatchStartDate, daysCount, bookedTickets, bookedHotels]
  );

  React.useEffect(() => {
    if (visible && bookedTickets.length === 0 && bookedHotels.length === 0 && typeof fetchBookings === 'function') {
      try {
        const p = fetchBookings();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }
  }, [visible]);

  React.useEffect(() => {
    if (visible) {
      const savedFlow = useBookingStore.getState?.()?.planBookingFlow;
      if (savedFlow?.resumeWizard && savedFlow?.mode === 'WIZARD' && savedFlow.wizardDraft) {
        const dr = savedFlow.wizardDraft;
        if (dr.selectedCity) setSelectedCity(dr.selectedCity);
        if (dr.daysCount) setDaysCount(dr.daysCount);
        if (dr.originAirport) setOriginAirport(dr.originAirport);
        clearPlanBookingFlow?.();
      }
    }
  }, [visible]);

  React.useEffect(() => {
    if (includeMatchedBookings && bookingMatch?.hotelBooking) {
      const mh = bookingMatch.hotelBooking;
      setStayType('hotel');
      setAssignedHotel({
        id: mh.hotelId || mh.id,
        name: mh.hotelName || mh.hotel?.name,
        address: mh.address || mh.hotel?.address || mh.city || selectedCity?.name,
        rating: mh.starRating || 4.8,
        voucherNumber: mh.voucherNumber || mh.voucherCode,
      });
      return;
    }
    if (cityData?.stay) {
      setAssignedHotel(cityData.stay);
    }
  }, [cityData, includeMatchedBookings, bookingMatch?.hotelBooking?.id]);

  const handleBookFromWizard = (kind) => {
    setQuickBookKind(kind);
  };

  // Filtered suggested hotels for Stay step search
  const suggestedHotelsList = useMemo(() => {
    const list = cityData?.suggestedHotels || [
      { id: 'h1', name: `${selectedCity?.name} Boutique Hotel`, address: `Central ${selectedCity?.name}`, rating: 4.8 },
      { id: 'h2', name: `${selectedCity?.name} Grand Palace`, address: `Downtown ${selectedCity?.name}`, rating: 4.9 },
    ];
    if (!hotelSearchQuery.trim()) return list;
    return list.filter(
      (h) =>
        h.name.toLowerCase().includes(hotelSearchQuery.toLowerCase()) ||
        h.address.toLowerCase().includes(hotelSearchQuery.toLowerCase())
    );
  }, [cityData, selectedCity, hotelSearchQuery]);

  // Handlers
  const handleSelectCity = (city) => {
    setSelectedCity((prev) => {
      if ((prev?.id && city?.id && prev.id !== city.id) || (prev?.name && city?.name && prev.name !== city.name)) {
        setSelectedSpots(new Set());
      }
      return city;
    });
    setCurrentStep(2); // Auto-advance to When?
  };

  const handleToggleInterest = (tagId) => {
    setSelectedInterests((prev) => {
      const next = new Set(prev);
      if (next.has(tagId)) {
        next.delete(tagId);
      } else {
        next.add(tagId);
      }
      return next;
    });
  };

  const handleToggleSpot = (spotId) => {
    setSelectedSpots((prev) => {
      const next = new Set(prev);
      if (next.has(spotId)) {
        next.delete(spotId);
      } else {
        next.add(spotId);
      }
      return next;
    });
  };

  const handleFinish = (overrideBreakfast = null) => {
    if (onComplete) {
      const resolvedBreakfast =
        typeof overrideBreakfast === 'boolean'
          ? overrideBreakfast
          : stayType === 'skip'
          ? false
          : hotelBreakfastIncluded;
      if (stayType !== 'skip' && resolvedBreakfast === null) {
        setBreakfastGateVisible(true);
        return;
      }
      const breakfastBool = Boolean(resolvedBreakfast);
      const numBudgetPerPerson = parseFloat(String(budgetPerPerson).replace(/[^0-9]/g, '')) || 2000000;
      const count = travelMode === 'solo' ? 1 : Math.max(1, travelersCount);
      const allCatalogSpots = (cityData?.categories || []).flatMap((cat) =>
        (cat.spots || []).map((s) => ({
          ...s,
          category: s.category || cat.title || cat.id || 'Sights',
        }))
      );
      const resolvedCenter =
        Number.isFinite(Number(selectedCity?.lat)) && Number.isFinite(Number(selectedCity?.lng))
          ? { lat: Number(selectedCity.lat), lng: Number(selectedCity.lng) }
          : null;
      const isCoordNearCenter = (sLat, sLng) => {
        if (!resolvedCenter || !Number.isFinite(sLat) || !Number.isFinite(sLng)) return true;
        const dLat = ((sLat - resolvedCenter.lat) * Math.PI) / 180;
        const dLng = ((sLng - resolvedCenter.lng) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((resolvedCenter.lat * Math.PI) / 180) *
            Math.cos((sLat * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) <= 100;
      };
      const selectedSpotDetails = allCatalogSpots
        .filter((s) => selectedSpots.has(s.id))
        .map((s) => {
          const rawLat = typeof s.lat === 'number' ? s.lat : Number(s.lat);
          const rawLng = typeof s.lng === 'number' ? s.lng : Number(s.lng);
          const hasValidCoord =
            Number.isFinite(rawLat) &&
            Number.isFinite(rawLng) &&
            !(rawLat === 0 && rawLng === 0) &&
            isCoordNearCenter(rawLat, rawLng);
          return {
            id: s.id,
            name: s.name,
            category: s.category || 'Sights',
            lat: hasValidCoord ? rawLat : undefined,
            lng: hasValidCoord ? rawLng : undefined,
            address: s.address || s.subtitle || '',
            duration: s.duration || 1.5,
            rating: s.rating || 4.6,
            image: s.image || null,
          };
        });
      const baseStay = stayType === 'skip' ? null : (assignedHotel || cityData?.stay || { name: `${selectedCity?.name || 'Hotel'} Stay` });
      const resolvedStayInfo = baseStay ? { ...baseStay, breakfastIncluded: breakfastBool } : null;
      const linkedBookingsPayload = includeMatchedBookings
        ? buildLinkedBookingsPayload({
            arrivalFlight: bookingMatch.arrivalFlight,
            returnFlight: bookingMatch.returnFlight,
            hotelBooking: stayType === 'skip' ? null : bookingMatch.hotelBooking,
            hotelBreakfastIncluded: breakfastBool,
          })
        : null;
      const parsedAnchors = parseAnchorPointsText(anchorInput);
      setBreakfastGateVisible(false);
      clearPlanBookingFlow?.();
      onComplete({
        customTitle: tripTitle.trim() || '',
        destination: selectedCity?.name || 'Da Nang',
        country: selectedCity?.country || 'Vietnam',
        startDate:
          effectiveMatchStartDate ||
          (bookingMatch.arrivalFlight?.arrivalTime || bookingMatch.arrivalFlight?.departureTime || '').slice(0, 10) ||
          new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
        cityCoords:
          Number.isFinite(Number(selectedCity?.lat)) && Number.isFinite(Number(selectedCity?.lng))
            ? { lat: Number(selectedCity.lat), lng: Number(selectedCity.lng) }
            : null,
        daysCount,
        tripPace,
        anchorPoints: parsedAnchors,
        preferencesNote: preferencesNote.trim(),
        selectedInterests: Array.from(selectedInterests),
        selectedSpots: Array.from(selectedSpots),
        selectedSpotDetails,
        stayType,
        hotelBreakfastIncluded: breakfastBool,
        stayInfo: resolvedStayInfo,
        assignedHotel: stayType === 'skip' ? null : (assignedHotel || null),
        ...(linkedBookingsPayload ? { linkedBookings: linkedBookingsPayload } : {}),
        inviteRole,
        travelMode,
        travelersCount: count,
        budgetPerPerson: numBudgetPerPerson,
        budget: count * numBudgetPerPerson,
      });
    }
  };

  if (!visible) return null;

  // Inner Wizard Content
  const wizardContent = (
    <View style={styles.contentWrap}>
      {/* Header Bar matching User Image 2-6 */}
      <View style={styles.header}>
        <TouchableOpacity
          testID="header-back-btn"
          style={styles.headerIconBtn}
          onPress={() => {
            if (currentStep > 1) {
              setCurrentStep(currentStep - 1);
            } else if (onClose) {
              onClose();
            }
          }}
          activeOpacity={0.7}
        >
          <Text style={styles.headerIconText}>‹</Text>
        </TouchableOpacity>

        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>{t('wizard.createTripTitle')}</Text>
          <Text style={[styles.headerSubtitle, { color: themeColors.textMuted }]}>
            {isVi
              ? `Bước ${currentStep} / 5 • ${currentStep === 1 ? 'Ở đâu' : currentStep === 2 ? 'Khi nào' : currentStep === 3 ? 'Nhóm' : currentStep === 4 ? 'Địa điểm' : 'Mời bạn'}`
              : `Step ${currentStep} of 5 • ${currentStep === 1 ? 'Where' : currentStep === 2 ? 'When' : currentStep === 3 ? 'Squad' : currentStep === 4 ? 'Spots' : 'Invite'}`}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={styles.progressPercentPill}>
            <Text style={styles.progressPercentText}>{Math.min(100, currentStep * 20)}%</Text>
          </View>
          <TouchableOpacity
            testID="header-close-btn"
            style={styles.headerIconBtn}
            onPress={() => onClose && onClose()}
            activeOpacity={0.7}
          >
            <Text style={styles.headerIconText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 5-Segment Progress Bar matching User Images */}
      <View testID="wizard-step-progress-bar" style={styles.stepProgressBarWrap}>
        {[1, 2, 3, 4, 5].map((st) => (
          <View
            key={st}
            style={[
              styles.stepProgressSegment,
              { backgroundColor: st <= currentStep ? (isDark ? '#FFFFFF' : '#0F172A') : (isDark ? '#334155' : '#E2E8F0') },
            ]}
          />
        ))}
      </View>

      {/* Summary Pill Bar on Steps 2 to 5 */}
      {currentStep > 1 ? (
        <View style={styles.wizardSummaryPillBar}>
          <Text style={styles.wizardSummaryPillText} numberOfLines={1}>
            {isVi
              ? `📍 ${selectedCity?.name} • ${daysCount} ngày (Cân bằng) • ${travelersCount} người • ${selectedSpots.size} điểm`
              : `📍 ${selectedCity?.name} • ${daysCount}d (Balanced) • ${travelersCount} pax • ${selectedSpots.size} spots`}
          </Text>
          <TouchableOpacity onPress={() => setCurrentStep(1)} style={styles.wizardSummaryEditBtn}>
            <Text style={styles.wizardSummaryEditText}>{isVi ? 'SỬA ✎' : 'EDIT ✎'}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Scrollable Accordion Cards Container */}
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollInner}
        showsVerticalScrollIndicator={false}
      >
        {/* ========================================================= */}
        {/* STEP 1: WHERE?                                            */}
        {/* ========================================================= */}
        {currentStep === 1 ? (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t('wizard.whereShort')}</Text>

            {/* Single Global Destination Search Input (Worldwide Coverage) */}
            <View style={styles.searchContainer}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                testID="destination-search-input"
                style={styles.searchInput}
                placeholder={t('wizard.searchCityMobilePlaceholder')}
                placeholderTextColor={themeColors.textMuted || '#94A3B8'}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* Live Worldwide Geocoder Results (Search or Selected Country) + 1-Tap Custom Destination */}
            {(searchQuery.trim().length >= 2 || (selectedCountryCode && selectedCountryCode !== 'ALL')) ? (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionEyebrow}>
                  {isLoadingGlobalCities
                    ? isVi
                      ? 'Đang tìm kiếm toàn cầu...'
                      : 'Searching Worldwide...'
                    : isVi
                    ? 'Kết quả toàn cầu'
                    : 'Worldwide Matches'}
                </Text>
                <View style={styles.trendingList}>
                  {liveGlobalCities.map((city) => (
                    <TouchableOpacity
                      key={city.id}
                      testID={`global-city-result-${city.id}`}
                      style={[
                        styles.trendingCard,
                        selectedCity?.name === city.name && styles.trendingCardActive,
                      ]}
                      onPress={() => handleSelectCity(city)}
                      activeOpacity={0.75}
                    >
                      <View style={styles.trendingLeft}>
                        <View style={styles.trendingFlag}>
                          <Text style={{ fontSize: 18 }}>{city.flag || '🌍'}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.trendingName}>{city.name}</Text>
                          <Text style={styles.trendingCountry}>
                            {[city.region, city.country].filter(Boolean).join(', ')}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.spotsCountBadge}>
                        <Text style={styles.spotsCountText}>{isVi ? 'AI toàn cầu' : 'Global AI'}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}

                  {searchQuery.trim().length >= 2 &&
                    !liveGlobalCities.some(
                      (c) => c.name?.toLowerCase() === searchQuery.trim().toLowerCase()
                    ) &&
                    !filteredTrending.some(
                      (c) => c.name?.toLowerCase() === searchQuery.trim().toLowerCase()
                    ) && (
                      <TouchableOpacity
                        testID="custom-global-destination-btn"
                        style={styles.trendingCard}
                        onPress={() =>
                          handleSelectCity({
                            id: `custom-${searchQuery.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                            name: searchQuery.trim(),
                            country: 'Worldwide',
                            code: 'GL',
                            flag: '🌍',
                            spotsCount: 15,
                          })
                        }
                        activeOpacity={0.75}
                      >
                        <View style={styles.trendingLeft}>
                          <View style={styles.trendingFlag}>
                            <Text style={{ fontSize: 18 }}>🌍</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.trendingName}>{searchQuery.trim()}</Text>
                            <Text style={styles.trendingCountry}>
                              {isVi ? 'Lập kế hoạch cùng AI 5 tác nhân toàn cầu' : 'Plan with Worldwide 5-Agent AI'}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.spotsCountBadge}>
                          <Text style={styles.spotsCountText}>{isVi ? 'Chọn ›' : 'Select ›'}</Text>
                        </View>
                      </TouchableOpacity>
                    )}
                </View>
              </View>
            ) : null}

            {/* Country Selector Chips: Pick Country then Pick City */}
            <View style={styles.countryFilterBlock}>
              <Text style={styles.sectionEyebrow}>
                {isVi ? 'Chọn quốc gia' : 'Select Country'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.countryFilterScroll}
              >
                {countryFilterOptions.map((ctry) => {
                  const isActive = selectedCountryCode === ctry.code;
                  const filterCode = ctry.code.toLowerCase() === 'all' ? 'all' : (ctry.code || ctry.id);
                  return (
                    <TouchableOpacity
                      key={ctry.id}
                      testID={`country-filter-${filterCode}`}
                      style={[
                        styles.countryChip,
                        isActive && styles.countryChipActive,
                      ]}
                      onPress={() => setSelectedCountryCode(ctry.code)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.countryChipText,
                          isActive && styles.countryChipTextActive,
                        ]}
                      >
                        {ctry.flag} {ctry.id === 'all' && isVi ? 'Tất cả điểm đến' : ctry.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Saved from Explore Section */}
            <View testID="wizard-saved-spots-section" style={styles.sectionBlock}>
              <Text style={styles.sectionEyebrow}>
                {isVi ? 'Đã lưu từ Khám phá' : 'Saved from Explore'}
              </Text>
              {favoritePlaces.length > 0 ? (
                <View style={{ gap: 8 }}>
                  {Object.entries(
                    favoritePlaces.reduce((acc, fp) => {
                      const c = fp.city || selectedCity?.name || 'Da Nang';
                      if (!acc[c]) acc[c] = [];
                      acc[c].push(fp);
                      return acc;
                    }, {})
                  ).map(([favCityName, spotsList]) => (
                    <TouchableOpacity
                      key={favCityName}
                      testID={`wizard-saved-city-${favCityName.toLowerCase().replace(/\s+/g, '-')}`}
                      style={styles.savedCard}
                      onPress={() => {
                        const matched = MOCK_CITIES.find(
                          (c) => c.name.toLowerCase() === favCityName.toLowerCase()
                        );
                        handleSelectCity(
                          matched || {
                            id: `fav-city-${favCityName}`,
                            name: favCityName,
                            country: spotsList[0]?.country || 'Explore',
                            lat: spotsList[0]?.lat,
                            lng: spotsList[0]?.lng,
                          }
                        );
                        setSelectedSpots((prev) => {
                          const next = new Set(prev);
                          spotsList.forEach((s) => {
                            if (s?.id) next.add(s.id);
                          });
                          return next;
                        });
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={styles.savedThumbWrap}>
                        <Text style={styles.flagIcon}>♥</Text>
                      </View>
                      <View style={styles.savedInfo}>
                        <Text style={styles.savedTitle}>{favCityName}</Text>
                        <Text style={styles.savedSub}>
                          {isVi
                            ? `${spotsList.length} điểm yêu thích: `
                            : `${spotsList.length} favorite ${spotsList.length === 1 ? 'place' : 'places'}: `}
                          {spotsList.slice(0, 2).map((s) => s.name).join(', ')}
                        </Text>
                      </View>
                      <Text style={styles.chevronIcon}>›</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={[styles.savedCard, { opacity: 0.85 }]}>
                  <View style={styles.savedThumbWrap}>
                    <Text style={styles.flagIcon}>📍</Text>
                  </View>
                  <View style={styles.savedInfo}>
                    <Text style={styles.savedTitle}>
                      {isVi ? 'Chưa có địa điểm đã lưu' : 'No Saved Places Yet'}
                    </Text>
                    <Text style={styles.savedSub}>
                      {isVi
                        ? 'Vào mục Khám phá → Địa điểm và chạm ❤️ vào nơi yêu thích để dùng ở đây'
                        : 'Tap Locate in Explore and tap ❤️ on any place to use it here'}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Trending Destinations */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionEyebrow}>{isVi ? 'Xu hướng' : 'Trending'}</Text>
              <View style={styles.trendingList}>
                {filteredTrending.map((city) => (
                  <TouchableOpacity
                    key={city.id}
                    testID={`trending-destination-${city.id}`}
                    accessibilityLabel={`wizard-dest-card-${city.name}`}
                    style={[
                      styles.trendingCard,
                      selectedCity?.id === city.id && styles.trendingCardActive,
                    ]}
                    onPress={() => handleSelectCity(city)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.trendingLeft}>
                      <View style={styles.trendingFlag}>
                        <Text style={{ fontSize: 18 }}>
                          {city.flag || countryFilterOptions.find((c) => c.code === city.code)?.flag || '🌍'}
                        </Text>
                      </View>
                      <View>
                        <Text testID={`wizard-dest-card-${city.name}`} style={styles.trendingName}>{city.name}</Text>
                        <Text style={styles.trendingCountry}>{city.country}</Text>
                      </View>
                    </View>
                    <View
                      testID={`dest-spots-badge-${city.name}`}
                      style={[
                        styles.spotsCountBadge,
                        selectedCity?.id === city.id && { backgroundColor: isDark ? '#FFFFFF' : '#0F172A' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.spotsCountText,
                          selectedCity?.id === city.id && { color: isDark ? '#0F172A' : '#FFFFFF' },
                        ]}
                      >
                        {isVi ? `${city.spotsCount} điểm` : `${city.spotsCount} spots`}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Optional Custom Plan Title (Visually separated below destinations so Step 1 has only 1 city search box) */}
            <View style={{ marginBottom: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: isDark ? '#2A2D35' : '#E2E8F0' }}>
              <Text style={styles.sectionEyebrow}>
                {isVi ? '✎ Tên chuyến đi tùy chọn (Không bắt buộc)' : '✎ Custom Trip Title (Optional)'}
              </Text>
              <TextInput
                testID="wizard-trip-name-input"
                style={[
                  styles.searchInput,
                  {
                    backgroundColor: isDark ? '#141519' : '#F8FAFC',
                    borderWidth: 1,
                    borderColor: isDark ? '#2A2D35' : '#E2E8F0',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    marginTop: 6,
                  },
                ]}
                placeholder={
                  isVi
                    ? 'VD: Du lịch Hè 2027 (tự đặt tên nếu để trống)'
                    : 'e.g. Summer Squad 2027 (auto-named if left blank)'
                }
                placeholderTextColor={themeColors.textMuted || '#94A3B8'}
                value={tripTitle}
                onChangeText={setTripTitle}
                maxLength={80}
              />
            </View>

            {/* Collapsed Accordion Pills for Next Steps */}
            <View style={styles.collapsedPillsWrap}>
              <TouchableOpacity
                testID="accordion-pill-when"
                style={styles.collapsedPill}
                onPress={() => setCurrentStep(2)}
                activeOpacity={0.7}
              >
                <Text style={styles.collapsedPillLabel}>{isVi ? 'Khi nào' : 'When'}</Text>
                <Text style={styles.collapsedPillValue}>{isVi ? 'Thêm ngày ›' : 'Add dates ›'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="accordion-pill-preferences"
                style={styles.collapsedPill}
                onPress={() => setCurrentStep(3)}
                activeOpacity={0.7}
              >
                <Text style={styles.collapsedPillLabel}>{isVi ? 'Sở thích' : 'Preferences'}</Text>
                <Text style={styles.collapsedPillValue}>{isVi ? 'Thêm sở thích ›' : 'Add interests ›'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* Collapsed Where Header Pill */
          <TouchableOpacity
            testID="accordion-pill-where-active"
            style={styles.collapsedHeaderCard}
            onPress={() => setCurrentStep(1)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={styles.collapsedHeaderEyebrow}>{isVi ? 'Ở đâu' : 'Where'}</Text>
              <Text style={styles.collapsedHeaderTitle}>
                {selectedCity?.name}, {selectedCity?.country === 'Worldwide' && isVi ? 'Toàn cầu' : selectedCity?.country}
              </Text>
            </View>
            <Text style={styles.editBtnText}>{isVi ? 'Sửa' : 'Edit'}</Text>
          </TouchableOpacity>
        )}

        {/* ========================================================= */}
        {/* STEP 2: WHEN? (IMG_7824)                                  */}
        {/* ========================================================= */}
        {currentStep === 2 ? (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t('wizard.whenShort')}</Text>

            {/* Flexible vs Specific Dates Switcher */}
            <View style={styles.segmentedControl}>
              <TouchableOpacity
                testID="when-toggle-flexible"
                style={[
                  styles.segmentBtn,
                  dateMode === 'flexible' && styles.segmentBtnActive,
                ]}
                onPress={() => setDateMode('flexible')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.segmentBtnText,
                    dateMode === 'flexible' && styles.segmentBtnTextActive,
                  ]}
                >
                  {isVi ? 'Linh hoạt' : 'Flexible'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="when-toggle-specific"
                style={[
                  styles.segmentBtn,
                  dateMode === 'specific' && styles.segmentBtnActive,
                ]}
                onPress={() => setDateMode('specific')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.segmentBtnText,
                    dateMode === 'specific' && styles.segmentBtnTextActive,
                  ]}
                >
                  {isVi ? 'Ngày cụ thể' : 'Specific Dates'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Number of Days Counter / Stepper */}
            <View style={styles.daysSelectorCard}>
              <Text style={styles.daysSelectorLabel}>{t('wizard.howManyDays')}</Text>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setDaysCount((prev) => Math.max(1, prev - 1))}
                  activeOpacity={0.7}
                >
                  <Text style={styles.stepperBtnText}>−</Text>
                </TouchableOpacity>

                <View testID="when-days-display" style={styles.daysDisplayBox}>
                  <Text style={styles.daysNumberText}>{daysCount}</Text>
                  <Text style={styles.daysSubText}>{isVi ? 'ngày' : 'days'}</Text>
                </View>

                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setDaysCount((prev) => prev + 1)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.stepperBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Nomadix Booking Auto-Match / Missing Booking CTA Panel */}
            {(bookingMatch.arrivalFlight || bookingMatch.hotelBooking) && (
              <View
                style={{
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#0B7A75',
                  backgroundColor: isDark ? '#122924' : '#ECFDF5',
                  padding: 12,
                  marginBottom: 14,
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0B7A75' }}>
                    {isVi
                      ? `ĐÃ KHỚP ĐẶT CHỖ NOMADIX (${selectedCity?.name})`
                      : `NOMADIX BOOKINGS MATCHED (${selectedCity?.name})`}
                  </Text>
                  <TouchableOpacity onPress={() => setIncludeMatchedBookings((v) => !v)}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0B7A75' }}>
                      {includeMatchedBookings
                        ? isVi
                          ? '✓ Đã liên kết'
                          : '✓ Linked'
                        : isVi
                        ? 'Liên kết'
                        : 'Link'}
                    </Text>
                  </TouchableOpacity>
                </View>
                {bookingMatch.arrivalFlight && (
                  <View
                    testID="wizard-booked-flight-card"
                    style={{
                      backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
                      borderRadius: 10,
                      padding: 9,
                      borderWidth: 1,
                      borderColor: isDark ? '#2A2D35' : '#D1FAE5',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: themeColors.text }}>
                      ✈ {bookingMatch.arrivalFlight.airlineName || (isVi ? 'Chuyến bay' : 'Flight')} {bookingMatch.arrivalFlight.flightNumber || ''} · PNR {bookingMatch.arrivalFlight.pnr}
                    </Text>
                    <Text style={{ fontSize: 11, color: themeColors.textMuted || '#64748B', marginTop: 2 }}>
                      {bookingMatch.arrivalFlight.origin} → {bookingMatch.arrivalFlight.destination} · {isVi ? 'Tự động khớp lịch ngày 1' : 'Adjusts Day 1 arrival schedule'}
                    </Text>
                  </View>
                )}
                {bookingMatch.hotelBooking && (
                  <View
                    testID="wizard-booked-hotel-card"
                    style={{
                      backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
                      borderRadius: 10,
                      padding: 9,
                      borderWidth: 1,
                      borderColor: isDark ? '#2A2D35' : '#D1FAE5',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: themeColors.text }}>
                      🏨 {bookingMatch.hotelBooking.hotelName || bookingMatch.hotelBooking.hotel?.name} · {isVi ? 'Mã đặt phòng' : 'Voucher'} {bookingMatch.hotelBooking.voucherNumber || bookingMatch.hotelBooking.voucherCode}
                    </Text>
                    <Text style={{ fontSize: 11, color: themeColors.textMuted || '#64748B', marginTop: 2 }}>
                      {isVi ? 'Tự động đặt làm nơi lưu trú hằng ngày' : 'Set automatically as your daily Base Hub'}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {(!bookingMatch.arrivalFlight || !bookingMatch.hotelBooking) && (
              <View
                testID="wizard-missing-bookings-card"
                style={{
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: isDark ? '#2A2D35' : '#E2E8F0',
                  backgroundColor: isDark ? '#16181D' : '#F8FAFC',
                  padding: 12,
                  marginBottom: 14,
                  gap: 10,
                }}
              >
                <View style={{ gap: 3 }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: '#0B7A75' }}>
                    {isVi ? 'CHUẨN BỊ CHUYẾN ĐI' : 'TRAVEL READINESS'}
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: themeColors.text, lineHeight: 18 }}>
                    {isVi
                      ? `Bạn đã đặt ${!bookingMatch.arrivalFlight && !bookingMatch.hotelBooking ? 'vé máy bay & khách sạn' : !bookingMatch.arrivalFlight ? 'vé máy bay' : 'khách sạn'} cho ${localizeCityName(selectedCity?.name || '', language) || 'chuyến đi'} chưa?`
                      : `Booked your ${!bookingMatch.arrivalFlight && !bookingMatch.hotelBooking ? 'flights & hotel' : !bookingMatch.arrivalFlight ? 'flight' : 'hotel'} for ${localizeCityName(selectedCity?.name || '', language) || 'your trip'} yet?`}
                  </Text>
                  {!bookingMatch.arrivalFlight && (
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: isDark ? '#94A3B8' : '#64748B', marginTop: 1 }}>
                      {isVi
                        ? `Chặng bay · ${originAirport} → ${resolveCityIataCode(selectedCity?.name || '')}`
                        : `Flight route · ${originAirport} → ${resolveCityIataCode(selectedCity?.name || '')}`}
                    </Text>
                  )}
                </View>

                <View
                  testID="wizard-readiness-actions-row"
                  style={{ flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'stretch', gap: 8 }}
                >
                  {!bookingMatch.arrivalFlight && (
                    <TouchableOpacity
                      testID="wizard-book-flight-btn"
                      accessibilityRole="button"
                      accessibilityLabel={
                        isVi
                          ? `Đặt vé bay từ ${originAirport} đến ${resolveCityIataCode(selectedCity?.name || '')}`
                          : `Book flight from ${originAirport} to ${resolveCityIataCode(selectedCity?.name || '')}`
                      }
                      onPress={() => handleBookFromWizard('FLIGHT')}
                      style={{
                        flexGrow: 1,
                        flexShrink: 1,
                        flexBasis: 0,
                        minWidth: 0,
                        minHeight: 44,
                        backgroundColor: '#0E1B2C',
                        paddingHorizontal: 8,
                        paddingVertical: 10,
                        borderRadius: 11,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <LucideIcon name="plane" size={14} color="#FFFFFF" />
                      <Text
                        style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '700', textAlign: 'center', flexShrink: 1 }}
                      >
                        {isVi ? 'Đặt vé bay' : 'Book flight'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {!bookingMatch.hotelBooking && (
                    <TouchableOpacity
                      testID="wizard-book-hotel-btn"
                      accessibilityRole="button"
                      accessibilityLabel={
                        isVi
                          ? `Đặt khách sạn tại ${localizeCityName(selectedCity?.name || '', language) || 'điểm đến'}`
                          : `Book hotel in ${localizeCityName(selectedCity?.name || '', language) || 'destination'}`
                      }
                      onPress={() => handleBookFromWizard('HOTEL')}
                      style={{
                        flexGrow: 1,
                        flexShrink: 1,
                        flexBasis: 0,
                        minWidth: 0,
                        minHeight: 44,
                        borderWidth: 1.5,
                        borderColor: '#0B7A75',
                        backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
                        paddingHorizontal: 8,
                        paddingVertical: 10,
                        borderRadius: 11,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <LucideIcon name="hotel" size={14} color="#0B7A75" />
                      <Text
                        style={{ color: '#0B7A75', fontSize: 13.5, fontWeight: '700', textAlign: 'center', flexShrink: 1 }}
                      >
                        {isVi ? 'Đặt khách sạn' : 'Book hotel'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Next Button */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => setDaysCount(3)}
                activeOpacity={0.7}
              >
                <Text style={styles.clearBtnText}>{isVi ? 'Đặt lại' : 'Reset'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="when-next-btn"
                style={styles.primaryNextBtn}
                onPress={() => setCurrentStep(3)}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryNextBtnText}>{isVi ? 'Tiếp tục →' : 'Next →'}</Text>
              </TouchableOpacity>
            </View>

            {/* Collapsed Preferences Pill below When */}
            <TouchableOpacity
              testID="accordion-pill-preferences"
              style={[styles.collapsedPill, { marginTop: 14 }]}
              onPress={() => setCurrentStep(3)}
              activeOpacity={0.7}
            >
              <Text style={styles.collapsedPillLabel}>{isVi ? 'Sở thích' : 'Preferences'}</Text>
              <Text style={styles.collapsedPillValue}>{isVi ? 'Thêm sở thích ›' : 'Add interests ›'}</Text>
            </TouchableOpacity>
          </View>
        ) : currentStep > 2 ? (
          /* Collapsed When Pill */
          <TouchableOpacity
            testID="accordion-pill-when-active"
            style={styles.collapsedHeaderCard}
            onPress={() => setCurrentStep(2)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={styles.collapsedHeaderEyebrow}>{isVi ? 'Khi nào' : 'When'}</Text>
              <Text style={styles.collapsedHeaderTitle}>
                {daysCount} {isVi ? 'ngày' : 'Days'} •{' '}
                {dateMode === 'flexible'
                  ? isVi
                    ? 'Ngày linh hoạt'
                    : 'Flexible Dates'
                  : isVi
                  ? 'Ngày cụ thể'
                  : 'Specific Dates'}
              </Text>
            </View>
            <Text style={styles.editBtnText}>{isVi ? 'Sửa' : 'Edit'}</Text>
          </TouchableOpacity>
        ) : null}

        {/* ========================================================= */}
        {/* STEP 3: PREFERENCES (Add interests & budget)               */}
        {/* ========================================================= */}
        {currentStep === 3 ? (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t('wizard.prefsBudgetTitle')}</Text>
            <Text style={styles.stepSub}>{t('wizard.prefsBudgetSub')}</Text>

            {/* Travel Mode & Estimated Budget (Who is traveling & budget) */}
            <View style={styles.wizardBudgetSection}>
              <Text style={styles.wizardSectionSubtitle}>{t('wizard.whoBudgetLabel')}</Text>

              <View style={styles.wizardBudgetModeRow}>
                <TouchableOpacity
                  testID="wizard-budget-mode-solo"
                  style={[
                    styles.wizardBudgetModeBtn,
                    travelMode === 'solo' && styles.wizardBudgetModeBtnActive,
                  ]}
                  onPress={() => {
                    setTravelMode('solo');
                    setTravelersCount(1);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.wizardBudgetModeBtnText,
                      travelMode === 'solo' && styles.wizardBudgetModeBtnTextActive,
                    ]}
                  >
                    {isVi ? 'Một mình (1 người)' : 'Solo (1 Traveler)'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  testID="wizard-budget-mode-group"
                  style={[
                    styles.wizardBudgetModeBtn,
                    travelMode === 'group' && styles.wizardBudgetModeBtnActive,
                  ]}
                  onPress={() => {
                    setTravelMode('group');
                    if (travelersCount <= 1) setTravelersCount(3);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.wizardBudgetModeBtnText,
                      travelMode === 'group' && styles.wizardBudgetModeBtnTextActive,
                    ]}
                  >
                    {isVi
                      ? `Nhóm (${travelMode === 'group' ? travelersCount : 3} người)`
                      : `Group (${travelMode === 'group' ? travelersCount : 3} Travelers)`}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.wizardBudgetInputRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.wizardInputLabel}>{t('wizard.costPerPerson')}</Text>
                  <TextInput
                    testID="wizard-budget-per-person"
                    style={styles.wizardBudgetTextInput}
                    keyboardType="numeric"
                    value={String(budgetPerPerson)}
                    onChangeText={setBudgetPerPerson}
                    placeholder={isVi ? 'VD: 2.000.000' : 'e.g. 2,000,000'}
                    placeholderTextColor="#64748B"
                  />
                </View>

                {travelMode === 'group' && (
                  <View style={{ width: 95 }}>
                    <Text style={styles.wizardInputLabel}>{t('wizard.travelers')}:</Text>
                    <TextInput
                      testID="wizard-travelers-count"
                      style={styles.wizardBudgetTextInput}
                      keyboardType="numeric"
                      value={String(travelersCount)}
                      onChangeText={(val) => setTravelersCount(Math.max(1, parseInt(val.replace(/[^0-9]/g, ''), 10) || 1))}
                      placeholder="3"
                      placeholderTextColor="#64748B"
                    />
                  </View>
                )}
              </View>

              <View style={styles.wizardBudgetPreviewBox}>
                <Text style={styles.wizardBudgetPreviewText}>
                  {isVi
                    ? `Dự kiến: ${travelMode === 'solo' ? 1 : travelersCount} người × ${Number(budgetPerPerson || 0).toLocaleString('vi-VN')} ₫ = ${((travelMode === 'solo' ? 1 : travelersCount) * Number(budgetPerPerson || 0)).toLocaleString('vi-VN')} ₫`
                    : `Est. Total: ${travelMode === 'solo' ? 1 : travelersCount} Traveler${(travelMode === 'solo' ? 1 : travelersCount) > 1 ? 's' : ''} × ${Number(budgetPerPerson || 0).toLocaleString('vi-VN')} ₫ = ${((travelMode === 'solo' ? 1 : travelersCount) * Number(budgetPerPerson || 0)).toLocaleString('vi-VN')} ₫`}
                </Text>
              </View>
            </View>

            <Text style={[styles.wizardSectionSubtitle, { marginTop: 14 }]}>{t('wizard.interestsTitle')}</Text>

            {/* Interest Chips Grid */}
            <View style={styles.interestChipsGrid}>
              {INTEREST_TAGS.map((tag) => {
                const isSelected = selectedInterests.has(tag.id);
                return (
                  <TouchableOpacity
                    key={tag.id}
                    testID={tag.testId}
                    style={[
                      styles.interestChip,
                      isSelected && styles.interestChipActive,
                    ]}
                    onPress={() => handleToggleInterest(tag.id)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.interestChipText,
                        isSelected && styles.interestChipTextActive,
                      ]}
                    >
                      {isVi ? tag.labelVi : tag.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Trip Pace Selector (RELAXED / BALANCED / PACKED) */}
            <Text style={[styles.wizardSectionSubtitle, { marginTop: 14 }]}>{t('wizard.paceDensityTitle')}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              {[
                { id: 'RELAXED', testId: 'wizard-pace-relaxed', label: isVi ? 'Thong thả' : 'Relaxed', sub: isVi ? '2-3 điểm/ngày' : '2-3/day' },
                { id: 'BALANCED', testId: 'wizard-pace-balanced', label: isVi ? 'Cân bằng' : 'Balanced', sub: isVi ? '3-4 điểm/ngày ★' : '3-4/day ★' },
                { id: 'PACKED', testId: 'wizard-pace-packed', label: isVi ? 'Dày đặc' : 'Packed', sub: isVi ? '5-6 điểm/ngày' : '5-6/day' },
              ].map((opt) => {
                const active = tripPace === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    testID={opt.testId}
                    onPress={() => setTripPace(opt.id)}
                    activeOpacity={0.75}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      paddingHorizontal: 8,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: active ? (isDark ? '#FFFFFF' : '#0E1B2C') : (isDark ? '#2A2D35' : '#E2E8F0'),
                      backgroundColor: active ? (isDark ? '#FFFFFF' : '#0E1B2C') : (isDark ? '#1C1D21' : '#F8FAFC'),
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: '800',
                        color: active ? (isDark ? '#0E1B2C' : '#FFFFFF') : (isDark ? '#FFFFFF' : '#0E1B2C'),
                      }}
                    >
                      {opt.label}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10.5,
                        marginTop: 2,
                        color: active ? (isDark ? '#334155' : '#CBD5E1') : (isDark ? '#94A3B8' : '#64748B'),
                      }}
                    >
                      {opt.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Optional Fixed-Time Anchor Points */}
            <Text style={[styles.wizardSectionSubtitle, { marginTop: 14 }]}>{t('wizard.anchorsLabel')}</Text>
            <TextInput
              testID="wizard-anchor-input"
              value={anchorInput}
              onChangeText={setAnchorInput}
              placeholder={t('wizard.anchorsPlaceholder')}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              style={{
                marginTop: 6,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDark ? '#2A2D35' : '#E2E8F0',
                backgroundColor: isDark ? '#1C1D21' : '#F8FAFC',
                color: isDark ? '#FFFFFF' : '#0E1B2C',
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 12.5,
              }}
            />

            {/* Strict Preferences / Dietary / Accessibility Rules */}
            <Text style={[styles.wizardSectionSubtitle, { marginTop: 14 }]}>
              {t('wizard.constraintsLabel')}
            </Text>
            <TextInput
              testID="wizard-preferences-input"
              value={preferencesNote}
              onChangeText={setPreferencesNote}
              placeholder={t('wizard.constraintsPlaceholder')}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              style={{
                marginTop: 6,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDark ? '#2A2D35' : '#E2E8F0',
                backgroundColor: isDark ? '#1C1D21' : '#F8FAFC',
                color: isDark ? '#FFFFFF' : '#0E1B2C',
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 12.5,
              }}
            />

            {/* Action Row */}
            <TouchableOpacity
              testID="preferences-next-btn"
              style={[styles.continueStickyBtn, { marginTop: 16 }]}
              onPress={() => setCurrentStep(4)}
              activeOpacity={0.85}
            >
              <Text style={styles.continueStickyBtnText}>{t('wizard.exploreSpotsBtn')}</Text>
            </TouchableOpacity>
          </View>
        ) : currentStep > 3 ? (
          /* Collapsed Preferences Pill */
          <TouchableOpacity
            testID="accordion-pill-pref-active"
            style={styles.collapsedHeaderCard}
            onPress={() => setCurrentStep(3)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={styles.collapsedHeaderEyebrow}>
                {isVi ? 'Sở thích & Ngân sách' : 'Preferences & Budget'}
              </Text>
              <Text style={styles.collapsedHeaderTitle}>
                {travelMode === 'solo'
                  ? isVi
                    ? 'Một mình'
                    : 'Solo'
                  : isVi
                  ? `Nhóm (${travelersCount})`
                  : `Group (${travelersCount})`}{' '}
                • {selectedInterests.size} {isVi ? 'sở thích' : 'Interests'}
              </Text>
            </View>
            <Text style={styles.editBtnText}>{isVi ? 'Sửa' : 'Edit'}</Text>
          </TouchableOpacity>
        ) : null}

        {/* ========================================================= */}
        {/* STEP 4: SPOTS GRID & MAP (IMG_7828)                       */}
        {/* ========================================================= */}
        {currentStep === 4 && (
          <View style={styles.stepCard}>
            {/* Toolbar */}
            <View style={styles.spotsToolbar}>
              <View style={styles.spotsToolbarLeft}>
                <Text style={styles.stepTitle}>{isVi ? 'Khám phá địa điểm' : 'Explore Spots'}</Text>
                <Text style={styles.spotsSubtitle}>
                  {selectedCity?.name} ({isVi ? `đã chọn ${selectedSpots.size}` : `${selectedSpots.size} chosen`})
                </Text>
              </View>

              {/* View Mode Switcher */}
              <View style={styles.viewModeSwitcher}>
                <TouchableOpacity
                  testID="spots-mode-grid"
                  style={[
                    styles.viewModeBtn,
                    spotsViewMode === 'grid' && styles.viewModeBtnActive,
                  ]}
                  onPress={() => setSpotsViewMode('grid')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.viewModeBtnText,
                      spotsViewMode === 'grid' && styles.viewModeBtnTextActive,
                    ]}
                  >
                    {isVi ? '⊞ Lưới' : '⊞ Grid'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  testID="spots-mode-map"
                  style={[
                    styles.viewModeBtn,
                    spotsViewMode === 'map' && styles.viewModeBtnActive,
                  ]}
                  onPress={() => setSpotsViewMode('map')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.viewModeBtnText,
                      spotsViewMode === 'map' && styles.viewModeBtnTextActive,
                    ]}
                  >
                    {isVi ? '🗺️ Bản đồ' : '🗺️ Map'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Map Canvas View */}
            {spotsViewMode === 'map' ? (
              <View testID="spots-map-canvas" style={styles.mapCanvasContainer}>
                <View style={styles.mapCanvasPlaceholder}>
                  <Text style={styles.mapCanvasIcon}>🗺️</Text>
                  <Text style={styles.mapCanvasTitle}>
                    {isVi ? 'Xem trước bản đồ Mapbox' : 'Interactive Mapbox Preview'}
                  </Text>
                  <Text style={styles.mapCanvasCoords}>
                    {isVi ? 'Tâm bản đồ' : 'Center'}: {selectedCity?.name} ({cityData?.categories?.[0]?.spots?.[0]?.lat},{' '}
                    {cityData?.categories?.[0]?.spots?.[0]?.lng})
                  </Text>
                  <View style={styles.mapPinsRow}>
                    {cityData?.categories?.flatMap((c) => c.spots).map((spot, idx) => (
                      <View
                        key={spot.id}
                        style={[
                          styles.mapPinBadge,
                          selectedSpots.has(spot.id) && styles.mapPinBadgeActive,
                        ]}
                      >
                        <Text style={styles.mapPinText}>
                          {idx + 1}. {spot.name.slice(0, 10)}...
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ) : (
              /* 2-Column Square Cards Grid View (IMG_7828) */
              <View testID="spots-grid-container" style={styles.gridContainer}>
                {cityData?.categories?.map((cat) => {
                  const isExpanded = expandedCategories.has(cat.id);
                  const spotsToDisplay = isExpanded ? cat.spots : cat.spots.slice(0, 2);
                  return (
                    <View key={cat.id} style={styles.categorySection}>
                      <View style={styles.categoryHeader}>
                        <Text style={styles.categoryTitle}>{wizardCatLabel(cat.name)}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={styles.categoryBadge}>
                            <Text style={styles.categoryBadgeText}>
                              {cat.spots.length} {isVi ? 'điểm' : 'spots'}
                            </Text>
                          </View>
                          {cat.spots.length > 2 && (
                            <TouchableOpacity
                              testID={`category-see-all-${cat.id}`}
                              onPress={() => toggleCategoryExpand(cat.id)}
                              activeOpacity={0.7}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Text style={styles.seeAllText}>
                                {isExpanded
                                  ? isVi
                                    ? 'Thu gọn'
                                    : 'Show less'
                                  : isVi
                                  ? 'Xem tất cả ›'
                                  : 'See all ›'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>

                      <View style={styles.spotsTwoColumnGrid}>
                        {spotsToDisplay.map((spot) => {
                        const isSelected = selectedSpots.has(spot.id);
                        return (
                          <TouchableOpacity
                            key={spot.id}
                            testID={spot.testId || `spot-card-${spot.id}`}
                            style={[
                              styles.spotCard,
                              isSelected && styles.spotCardSelected,
                            ]}
                            onPress={() => handleToggleSpot(spot.id)}
                            onLongPress={() => handleOpenSpotDetail(spot)}
                            activeOpacity={0.8}
                          >
                            <View style={styles.spotImageWrap}>
                              <Image
                                source={{ uri: spot.image }}
                                style={styles.spotImage}
                                resizeMode="cover"
                              />

                              {/* Selection Checkmark Circle in Top-Right */}
                              <View
                                style={[
                                  styles.selectionCircle,
                                  isSelected && styles.selectionCircleActive,
                                ]}
                              >
                                <Text style={styles.checkmarkText}>
                                  {isSelected ? '✓' : ''}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.spotCardInfo}>
                              <Text style={styles.spotCardName} numberOfLines={1}>
                                {spot.name}
                              </Text>
                              <Text style={styles.spotCardSubtitle} numberOfLines={1}>
                                {spot.subtitle}
                              </Text>
                              <View style={styles.spotMetaRow}>
                                <View style={styles.spotMetaLeft}>
                                  <Text style={styles.spotRating}>★ {spot.rating}</Text>
                                  <Text style={styles.spotDuration}>⏱ {spot.duration}h</Text>
                                </View>
                                {/* Details Button at bottom of card */}
                                <TouchableOpacity
                                  testID={`spot-details-btn-${spot.id}`}
                                  style={styles.spotDetailsBtnBottom}
                                  onPress={() => handleOpenSpotDetail(spot)}
                                  activeOpacity={0.7}
                                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                  <Text style={styles.spotDetailsBtnBottomText}>
                                    {isVi ? 'Chi tiết ℹ️' : 'Details ℹ️'}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
              </View>
            )}

            {/* Continue Sticky Button */}
            <TouchableOpacity
              testID="spots-continue-btn"
              style={styles.continueStickyBtn}
              onPress={() => setCurrentStep(5)}
              activeOpacity={0.85}
            >
              <Text style={styles.continueStickyBtnText}>
                {isVi
                  ? `Tiếp tục (đã chọn ${selectedSpots.size} điểm) →`
                  : `Continue (${selectedSpots.size} Spots Selected) →`}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ========================================================= */}
        {/* STEP 5: WHERE ARE YOU STAYING? (IMG_7825 & IMG_7826)      */}
        {/* ========================================================= */}
        {currentStep === 5 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t('wizard.stayHeading')}</Text>
            <Text style={styles.stepSub}>
              {isVi ? 'Bỏ qua nếu bạn chưa quyết định nơi ở' : "Skip if you haven't decided yet"}
            </Text>

            {/* Options List (Image 2 Exact Match) */}
            <View style={styles.stayOptionsList}>
              <TouchableOpacity
                testID="stay-option-hotel"
                style={[
                  styles.stayOptionRowCard,
                  stayType === 'hotel' && styles.stayOptionRowCardActive,
                ]}
                onPress={() => setStayType('hotel')}
                activeOpacity={0.8}
              >
                <View style={[styles.stayOptionIconContainer, styles.hotelIconContainer]}>
                  <Text style={styles.stayOptionIconText}>🛏️</Text>
                </View>
                <Text style={styles.stayOptionRowTitle}>{isVi ? 'Khách sạn' : 'Hotel'}</Text>
              </TouchableOpacity>

              {/* Hotel Search and Assignment Section */}
              {stayType === 'hotel' && (
                <View style={styles.hotelSearchContainer}>
                  <Text style={styles.hotelSearchLabel}>
                    {isVi
                      ? `Tìm & chọn khách sạn tại ${selectedCity?.name}:`
                      : `Search & assign your hotel in ${selectedCity?.name}:`}
                  </Text>
                  <View style={styles.hotelSearchInputRow}>
                    <Text style={{ fontSize: 16, marginRight: 6 }}>🔍</Text>
                    <TextInput
                      testID="hotel-search-input"
                      style={styles.hotelSearchInput}
                      placeholder={
                        isVi
                          ? `Tìm khách sạn tại ${selectedCity?.name || 'thành phố'}...`
                          : `Search hotel in ${selectedCity?.name || 'city'}...`
                      }
                      placeholderTextColor={themeColors.textMuted || '#94A3B8'}
                      value={hotelSearchQuery}
                      onChangeText={setHotelSearchQuery}
                    />
                  </View>

                  {/* Assigned Hotel confirmation card */}
                  {assignedHotel && (
                    <View testID="assigned-hotel-card" style={styles.assignedHotelCard}>
                      <View style={styles.assignedHotelLeft}>
                        <Text style={{ fontSize: 20, marginRight: 8 }}>🏨</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.assignedHotelName}>{assignedHotel.name}</Text>
                          <Text style={styles.assignedHotelAddress} numberOfLines={1}>
                            {assignedHotel.address}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.assignedHotelBadge}>
                        <Text style={styles.assignedHotelBadgeText}>
                          {isVi ? '✓ Đã chọn' : '✓ Assigned'}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Suggestions List */}
                  <View testID="hotel-search-suggestions" style={styles.hotelSuggestionsList}>
                    {suggestedHotelsList
                      .filter((hotel) => hotel.name !== assignedHotel?.name)
                      .slice(0, 3)
                      .map((hotel, idx) => (
                      <TouchableOpacity
                        key={hotel.id || idx}
                        testID={`hotel-suggestion-${idx}`}
                        style={styles.hotelSuggestionRow}
                        onPress={() => {
                          setAssignedHotel(hotel);
                          setHotelSearchQuery(hotel.name);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={{ fontSize: 16, marginRight: 8 }}>🛏️</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.hotelSuggestionName}>{hotel.name}</Text>
                          <Text style={styles.hotelSuggestionSub} numberOfLines={1}>
                            {hotel.address}
                          </Text>
                        </View>
                        <Text style={styles.hotelSuggestionRating}>★ {hotel.rating || 4.8}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              <TouchableOpacity
                testID="stay-option-airbnb"
                style={[
                  styles.stayOptionRowCard,
                  stayType === 'airbnb' && styles.stayOptionRowCardActive,
                ]}
                onPress={() => setStayType('airbnb')}
                activeOpacity={0.8}
              >
                <View style={[styles.stayOptionIconContainer, styles.airbnbIconContainer]}>
                  <Text style={styles.stayOptionIconText}>🏠</Text>
                </View>
                <Text style={styles.stayOptionRowTitle}>
                  {isVi ? 'Airbnb / Căn hộ thuê' : 'Airbnb / Rental'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="stay-option-friends"
                style={[
                  styles.stayOptionRowCard,
                  stayType === 'friends' && styles.stayOptionRowCardActive,
                ]}
                onPress={() => setStayType('friends')}
                activeOpacity={0.8}
              >
                <View style={[styles.stayOptionIconContainer, styles.friendsIconContainer]}>
                  <Text style={styles.stayOptionIconText}>👥</Text>
                </View>
                <Text style={styles.stayOptionRowTitle}>
                  {isVi ? 'Ở cùng bạn bè' : 'Staying with Friends'}
                </Text>
              </TouchableOpacity>

              {/* Divider row (Image 2) */}
              <View testID="stay-or-divider" style={styles.stayOrDividerRow}>
                <View style={styles.stayOrDividerLine} />
                <Text style={styles.stayOrDividerText}>{isVi ? 'HOẶC' : 'OR'}</Text>
                <View style={styles.stayOrDividerLine} />
              </View>

              <TouchableOpacity
                testID="stay-option-skip"
                style={[
                  styles.stayOptionRowCard,
                  stayType === 'skip' && styles.stayOptionRowCardActive,
                ]}
                onPress={() => setStayType('skip')}
                activeOpacity={0.8}
              >
                <View style={[styles.stayOptionIconContainer, styles.skipIconContainer]}>
                  <Text style={styles.stayOptionIconText}>🕒</Text>
                </View>
                <View style={styles.stayOptionRowTextCol}>
                  <Text style={styles.stayOptionRowTitle}>
                    {isVi ? 'Để sau' : 'Skip for now'}
                  </Text>
                  <Text style={styles.stayOptionRowSub}>
                    {isVi ? 'Chưa đặt phòng' : 'Not booked yet'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {stayType !== 'skip' && (
              <View style={{ marginTop: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: themeColors.border || '#E2E8F0', backgroundColor: themeColors.surface || '#F8FAFC' }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: themeColors.text || '#0F172A', marginBottom: 4 }}>
                  {isVi
                    ? 'Nơi lưu trú của bạn có bao gồm bữa sáng mỗi ngày không?'
                    : 'Does your stay include daily breakfast?'}
                </Text>
                <Text style={{ fontSize: 11, color: themeColors.textMuted || '#64748B', marginBottom: 10 }}>
                  {isVi
                    ? 'Cần thiết để AI sắp xếp đủ 3 bữa/ngày (bữa sáng tại khách sạn lúc 07:30 hoặc quán ăn sáng gần đó).'
                    : 'Required so AI schedules 3 meals/day cleanly (either Hotel Breakfast at 07:30 or nearby morning eateries).'}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    testID="stay-breakfast-yes"
                    onPress={() => setHotelBreakfastIncluded(true)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: hotelBreakfastIncluded === true ? '#0B7A75' : (themeColors.border || '#E2E8F0'),
                      backgroundColor: hotelBreakfastIncluded === true ? '#0B7A75' : (themeColors.card || '#FFFFFF'),
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: hotelBreakfastIncluded === true ? '#FFFFFF' : (themeColors.text || '#0F172A') }}>
                      {isVi ? 'Có, tại khách sạn' : 'Yes, at Hotel'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    testID="stay-breakfast-no"
                    onPress={() => setHotelBreakfastIncluded(false)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: hotelBreakfastIncluded === false ? '#0B7A75' : (themeColors.border || '#E2E8F0'),
                      backgroundColor: hotelBreakfastIncluded === false ? '#0B7A75' : (themeColors.card || '#FFFFFF'),
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: hotelBreakfastIncluded === false ? '#FFFFFF' : (themeColors.text || '#0F172A') }}>
                      {isVi ? 'Không, ăn bên ngoài' : 'No, Plan Local'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Continue to Invites */}
            <TouchableOpacity
              testID="stay-continue-btn"
              style={styles.continueStickyBtn}
              onPress={() => setCurrentStep(6)}
              activeOpacity={0.85}
            >
              <Text style={styles.continueStickyBtnText}>{t('wizard.continueInvites')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ========================================================= */}
        {/* STEP 6: INVITE FRIENDS (IMG_7827)                         */}
        {/* ========================================================= */}
        {currentStep === 6 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t('wizard.inviteFriendsTitle')}</Text>
            <Text style={styles.stepSub}>
              {isVi
                ? 'Chia sẻ thẻ hành trình để bạn bè cùng bình chọn và xem các điểm dừng.'
                : 'Share your itinerary boarding pass so friends can vote and edit stops.'}
            </Text>

            {/* Boarding Pass Ticket Card (IMG_7827) */}
            <View testID="invite-ticket-card" style={styles.ticketCard}>
              <View style={styles.ticketHeader}>
                <View>
                  <Text style={styles.ticketEyebrow}>
                    {isVi ? 'HÀNH TRÌNH NHÓM NOMADIX' : 'NOMADIX SQUAD EXPEDITION'}
                  </Text>
                  <Text style={styles.ticketDestTitle}>
                    {isVi ? `Chuyến đi ${selectedCity?.name}` : `${selectedCity?.name} Trip`}
                  </Text>
                </View>
                <View style={styles.ticketLogoBadge}>
                  <Text style={styles.ticketLogoText}>NX</Text>
                </View>
              </View>

              <View style={styles.ticketDivider}>
                <View style={styles.ticketNotchLeft} />
                <View style={styles.ticketDashedLine} />
                <View style={styles.ticketNotchRight} />
              </View>

              <View style={styles.ticketBody}>
                <View style={styles.ticketMetaRow}>
                  <View>
                    <Text style={styles.ticketMetaLabel}>{isVi ? 'THỜI LƯỢNG' : 'DURATION'}</Text>
                    <Text style={styles.ticketMetaVal}>
                      {daysCount} {isVi ? 'ngày' : 'Days'}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.ticketMetaLabel}>{isVi ? 'ĐỊA ĐIỂM' : 'SPOTS'}</Text>
                    <Text style={styles.ticketMetaVal}>
                      {selectedSpots.size} {isVi ? 'đã chọn' : 'Selected'}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.ticketMetaLabel}>{isVi ? 'VAI TRÒ' : 'ROLE'}</Text>
                    <Text style={styles.ticketMetaVal}>
                      {isVi ? (inviteRole === 'OWNER' ? 'Chủ chuyến' : 'Thành viên') : inviteRole}
                    </Text>
                  </View>
                </View>

                {/* Shareable Link Box */}
                <View style={styles.inviteLinkBox}>
                  <Text style={styles.inviteLinkText} numberOfLines={1}>
                    https://nomadix.app/join/{selectedCity?.id || 'trip'}?code=NX9281
                  </Text>
                  <TouchableOpacity
                    style={styles.copyLinkBtn}
                    onPress={() => setInviteCopied(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.copyLinkText}>
                      {inviteCopied
                        ? isVi
                          ? 'Đã chép ✓'
                          : 'Copied ✓'
                        : isVi
                        ? 'Sao chép'
                        : 'Copy'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Role Badge (OWNER invites members with canonical USER role) */}
                <View testID="invite-role-selector" style={styles.roleSelectorRow}>
                  <Text style={styles.roleSelectorLabel}>
                    {isVi ? 'Quyền bạn đồng hành:' : 'Companion Access:'}
                  </Text>
                  <View style={styles.rolePillsWrap}>
                    <View style={[styles.rolePill, styles.rolePillActive]}>
                      <Text style={[styles.rolePillText, styles.rolePillTextActive]}>
                        {isVi ? 'Thành viên' : 'USER (Member)'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Final Submit / Share and View Plan Button */}
            <TouchableOpacity
              testID="invite-share-view-plan-btn"
              style={styles.continueStickyBtn}
              onPress={() => handleFinish()}
              activeOpacity={0.85}
            >
              <Text style={styles.continueStickyBtnText}>
                {isVi ? 'Chia sẻ lời mời & Xem lịch trình ✨' : 'Share Invite & View Plan ✨'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Spot Detail Modal (OpenTripMap Data) */}
      <Modal
        visible={Boolean(detailSpot)}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDetailSpot(null)}
      >
        <View style={styles.detailModalOverlay}>
          <View testID="spot-detail-modal" style={styles.detailModalContent}>
            {detailSpot && (
              <>
                {/* Cover Image Gallery & Close Button */}
                {(() => {
                  const galleryImages = getSpotGalleryImages(detailSpot);
                  const currentImageUri = galleryImages[activePhotoIdx] || detailSpot.image;

                  return (
                    <>
                      <View style={styles.detailImageContainer}>
                        <Image
                          testID="spot-detail-image"
                          source={{ uri: currentImageUri }}
                          style={styles.detailImage}
                          resizeMode="cover"
                        />
                        <TouchableOpacity
                          testID="spot-detail-close-btn"
                          style={styles.detailCloseBtn}
                          onPress={() => setDetailSpot(null)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.detailCloseText}>✕</Text>
                        </TouchableOpacity>

                        {/* Photo Counter Pill (e.g. 📷 1/4) */}
                        <View testID="spot-detail-photo-counter" style={styles.detailPhotoCounter}>
                          <Text style={styles.detailPhotoCounterText}>
                            📷 {activePhotoIdx + 1}/{galleryImages.length}
                          </Text>
                        </View>

                        <View style={styles.detailCategoryBadge}>
                          <Text style={styles.detailCategoryText}>
                            {isVi
                              ? wizardCatLabel(detailSpot.kinds ? detailSpot.kinds.split(',')[0] : 'Attraction').toUpperCase()
                              : detailSpot.kinds
                              ? detailSpot.kinds.split(',')[0].toUpperCase()
                              : 'ATTRACTION'}
                          </Text>
                        </View>
                      </View>

                      {/* Interactive Thumbnails Row for 3-4 Photos */}
                      <View testID="spot-detail-thumbnails" style={styles.detailThumbnailsRow}>
                        {galleryImages.map((thumbUri, idx) => {
                          const isActive = activePhotoIdx === idx;
                          return (
                            <TouchableOpacity
                              key={`thumb-btn-${idx}`}
                              testID={`spot-detail-thumb-${idx}`}
                              style={[
                                styles.detailThumbBtn,
                                isActive && styles.detailThumbBtnActive,
                              ]}
                              onPress={() => setActivePhotoIdx(idx)}
                              activeOpacity={0.8}
                            >
                              <Image
                                testID={`spot-detail-gallery-image-${idx}`}
                                source={{ uri: thumbUri }}
                                style={styles.detailThumbImg}
                                resizeMode="cover"
                              />
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </>
                  );
                })()}

                <ScrollView style={styles.detailBodyScroll} showsVerticalScrollIndicator={false}>
                  {/* Title & Rating */}
                  <Text testID="spot-detail-name" style={styles.detailTitle}>
                    {detailSpot.name}
                  </Text>

                  <View style={styles.detailMetaRow}>
                    <View style={styles.detailMetaItem}>
                      <Text testID="spot-detail-rating" style={styles.detailRatingText}>
                        ★ {detailSpot.rating || 4.8}{' '}
                        {detailSpot.rate
                          ? isVi
                            ? `• Điểm nổi bật ${detailSpot.rate}★`
                            : `• Top ${detailSpot.rate}★ Landmark`
                          : ''}
                      </Text>
                    </View>
                    <View style={styles.detailMetaItem}>
                      <Text testID="spot-detail-duration" style={styles.detailDurationText}>
                        ⏱ {detailSpot.duration || 1.5} {isVi ? 'giờ tham quan' : 'h visit'}
                      </Text>
                    </View>
                  </View>

                  {/* Address */}
                  <View style={styles.detailAddressBox}>
                    <Text style={styles.detailAddressIcon}>📍</Text>
                    <Text testID="spot-detail-address" style={styles.detailAddressText}>
                      {detailSpot.address || `${detailSpot.lat}, ${detailSpot.lng}`}
                    </Text>
                  </View>

                  {/* Description (Wikipedia extract from OpenTripMap) */}
                  <View style={styles.detailDescSection}>
                    <Text style={styles.detailDescHeader}>
                      {isVi ? 'Giới thiệu điểm đến' : 'About This Destination'}
                    </Text>
                    <Text testID="spot-detail-description" style={styles.detailDescText}>
                      {detailSpot.description ||
                        (isVi
                          ? `${detailSpot.name} là điểm tham quan nổi bật với kiến trúc ấn tượng, chiều sâu lịch sử và khung cảnh tuyệt đẹp.`
                          : `${detailSpot.name} is a premier attraction featuring remarkable architecture, rich historical significance, and panoramic views.`)}
                    </Text>
                  </View>
                </ScrollView>

                {/* Action Footer Button */}
                <View style={styles.detailFooter}>
                  <TouchableOpacity
                    testID="spot-detail-toggle-btn"
                    style={[
                      styles.detailToggleBtn,
                      selectedSpots.has(detailSpot.id) && styles.detailToggleBtnSelected,
                    ]}
                    onPress={() => handleToggleSpot(detailSpot.id)}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.detailToggleBtnText,
                        selectedSpots.has(detailSpot.id) && styles.detailToggleBtnTextSelected,
                      ]}
                    >
                      {selectedSpots.has(detailSpot.id)
                        ? isVi
                          ? '✓ Đã chọn (Chạm để bỏ)'
                          : '✓ Spot Selected (Tap to remove)'
                        : isVi
                        ? '+ Chọn điểm này'
                        : '+ Select This Spot'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Hotel Breakfast Confirmation Gate Modal */}
      {breakfastGateVisible && (
        <Modal
          visible={breakfastGateVisible}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setBreakfastGateVisible(false)}
        >
          <View testID="stay-breakfast-gate-modal" style={styles.detailModalOverlay}>
            <View style={[styles.detailModalContent, { padding: 20, maxHeight: 320 }]}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: themeColors.text || '#0F172A', marginBottom: 8 }}>
                {isVi
                  ? `${assignedHotel?.name || 'Khách sạn / nơi ở'} có bao gồm bữa sáng không?`
                  : `Does ${assignedHotel?.name || 'your hotel/stay'} include breakfast?`}
              </Text>
              <Text style={{ fontSize: 13, color: themeColors.textMuted || '#64748B', marginBottom: 16 }}>
                {isVi
                  ? 'Vui lòng xác nhận trước khi tạo lịch trình để Nomadix xếp đủ 3 bữa mỗi ngày (Sáng, Trưa & Tối) hợp lý.'
                  : 'Please confirm before generating so Nomadix schedules all 3 daily meals (Breakfast, Lunch & Dinner) accurately.'}
              </Text>
              <TouchableOpacity
                testID="stay-gate-breakfast-yes"
                onPress={() => {
                  setHotelBreakfastIncluded(true);
                  setBreakfastGateVisible(false);
                  handleFinish(true);
                }}
                style={{ backgroundColor: '#0B7A75', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginBottom: 10 }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                  {isVi ? 'Có — Bao gồm bữa sáng tại khách sạn' : 'Yes — Breakfast included at hotel'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="stay-gate-breakfast-no"
                onPress={() => {
                  setHotelBreakfastIncluded(false);
                  setBreakfastGateVisible(false);
                  handleFinish(false);
                }}
                style={{ backgroundColor: themeColors.surface || '#F1F5F9', paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: themeColors.border || '#CBD5E1' }}
              >
                <Text style={{ color: themeColors.text || '#0F172A', fontWeight: '800', fontSize: 13 }}>
                  {isVi ? 'Không — Tìm quán ăn sáng địa phương' : 'No — Find local breakfast places'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      <InPlanQuickBookModal
        visible={Boolean(quickBookKind)}
        initialKind={quickBookKind || 'HOTEL'}
        destinationCity={selectedCity?.name || 'Đà Nẵng'}
        countryCode={selectedCity?.countryCode || null}
        lat={Number.isFinite(Number(selectedCity?.lat)) ? Number(selectedCity.lat) : null}
        lng={Number.isFinite(Number(selectedCity?.lng)) ? Number(selectedCity.lng) : null}
        originIata={originAirport || 'SGN'}
        startDate={
          effectiveMatchStartDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10)
        }
        endDate={computeTripEndDate(
          effectiveMatchStartDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
          daysCount
        )}
        passengers={travelMode === 'solo' ? 1 : Math.max(1, travelersCount)}
        onClose={() => setQuickBookKind(null)}
        onBookedFlight={() => {
          setIncludeMatchedBookings(true);
          setQuickBookKind(null);
        }}
        onBookedHotel={(stay, rawHotel) => {
          setIncludeMatchedBookings(true);
          const resolvedName = stay?.hotelName || rawHotel?.name || selectedCity?.name;
          setStayType('hotel');
          setAssignedHotel({
            id: stay?.hotelId || stay?.id || rawHotel?.id,
            name: resolvedName,
            address: stay?.address || rawHotel?.address || selectedCity?.name,
            rating: stay?.starRating || rawHotel?.starRating || 4.8,
            voucherNumber: stay?.voucherNumber || stay?.voucherCode,
            lat: stay?.lat ?? rawHotel?.lat,
            lng: stay?.lng ?? rawHotel?.lng,
          });
          if (typeof rawHotel?.breakfastIncluded === 'boolean') {
            setHotelBreakfastIncluded(rawHotel.breakfastIncluded);
          } else if (typeof stay?.breakfastIncluded === 'boolean') {
            setHotelBreakfastIncluded(stay.breakfastIncluded);
          }
          setQuickBookKind(null);
        }}
      />
    </View>
  );

  // If inline mode: render in View so bottom navigation dock stays visible
  if (inline) {
    return (
      <View testID="accordion-wizard-inline-container" style={[styles.inlineRoot, { backgroundColor: themeColors.background }]}>
        {wizardContent}
      </View>
    );
  }

  // Otherwise render in standard Modal
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]}>
        {wizardContent}
      </SafeAreaView>
    </Modal>
  );
}

function getStyles(themeColors, isDark) {
  const primaryColor = isDark ? '#FFFFFF' : '#0F172A'; // Black/White per Image 1
  const primaryText = isDark ? '#0F172A' : '#FFFFFF';
  const bgCard = isDark ? '#1C1D21' : '#FFFFFF';
  const bgSubtle = isDark ? '#121316' : '#F8FAFC';
  const borderCol = isDark ? '#2A2D35' : '#E2E8F0';
  const textCol = isDark ? '#FFFFFF' : '#0F172A';
  const textMuted = isDark ? '#94A3B8' : '#64748B';

  return StyleSheet.create({
    container: {
      flex: 1,
    },
    inlineRoot: {
      flex: 1,
      width: '100%',
    },
    contentWrap: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: borderCol,
    },
    headerIconBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: bgCard,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: borderCol,
    },
    headerIconText: {
      fontSize: 18,
      color: textCol,
      fontWeight: 'bold',
      marginTop: -2,
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: textCol,
      letterSpacing: -0.3,
    },
    headerSubtitle: {
      fontSize: 11,
      fontWeight: '600',
      marginTop: 2,
    },
    progressPercentPill: {
      backgroundColor: 'rgba(16, 185, 129, 0.15)',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 12,
    },
    progressPercentText: {
      fontSize: 12,
      fontWeight: '800',
      color: '#10B981',
    },
    stepProgressBarWrap: {
      flexDirection: 'row',
      gap: 6,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    stepProgressSegment: {
      flex: 1,
      height: 4,
      borderRadius: 2,
    },
    wizardSummaryPillBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: bgCard,
      borderWidth: 1,
      borderColor: borderCol,
      borderRadius: 16,
      marginHorizontal: 16,
      marginVertical: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    wizardSummaryPillText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '700',
      color: textCol,
      marginRight: 8,
    },
    wizardSummaryEditBtn: {
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    wizardSummaryEditText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#64748B',
    },
    scrollContent: {
      flex: 1,
    },
    scrollInner: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      paddingBottom: 40,
    },
    stepCard: {
      backgroundColor: bgCard,
      borderRadius: 24,
      padding: 20,
      borderWidth: 1,
      borderColor: borderCol,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.3 : 0.05,
      shadowRadius: 12,
      elevation: 3,
    },
    stepTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: textCol,
      letterSpacing: -0.5,
      marginBottom: 8,
    },
    stepSub: {
      fontSize: 13,
      color: textMuted,
      marginBottom: 16,
      lineHeight: 18,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: bgSubtle,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: borderCol,
      paddingHorizontal: 12,
      marginVertical: 12,
      height: 44,
    },
    searchIcon: {
      fontSize: 14,
      marginRight: 8,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: textCol,
      fontWeight: '500',
    },
    countryFilterBlock: {
      marginTop: 14,
      marginBottom: 6,
    },
    countryFilterScroll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 4,
    },
    countryChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: bgCard,
      borderWidth: 1,
      borderColor: borderCol,
    },
    countryChipActive: {
      backgroundColor: primaryColor,
      borderColor: primaryColor,
    },
    countryChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: textCol,
    },
    countryChipTextActive: {
      color: primaryText,
      fontWeight: '800',
    },
    sectionBlock: {
      marginTop: 16,
    },
    sectionEyebrow: {
      fontSize: 12,
      fontWeight: '800',
      color: textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginBottom: 8,
    },
    savedCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: bgSubtle,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: borderCol,
    },
    savedThumbWrap: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backgroundColor: bgCard,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    flagIcon: {
      fontSize: 20,
    },
    savedInfo: {
      flex: 1,
    },
    savedTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: textCol,
    },
    savedSub: {
      fontSize: 12,
      color: textMuted,
      marginTop: 2,
    },
    chevronIcon: {
      fontSize: 18,
      color: textMuted,
      fontWeight: 'bold',
    },
    trendingList: {
      gap: 8,
    },
    trendingCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: bgSubtle,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: borderCol,
      marginBottom: 6,
    },
    trendingCardActive: {
      borderColor: primaryColor,
      backgroundColor: isDark ? '#23252A' : '#F1F5F9',
    },
    trendingLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    trendingFlag: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: bgCard,
      alignItems: 'center',
      justifyContent: 'center',
    },
    trendingName: {
      fontSize: 14,
      fontWeight: '700',
      color: textCol,
    },
    trendingCountry: {
      fontSize: 12,
      color: textMuted,
      marginTop: 2,
    },
    spotsCountBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      backgroundColor: isDark ? '#2A2D35' : '#E2E8F0',
    },
    spotsCountText: {
      fontSize: 11,
      fontWeight: '700',
      color: textMuted,
    },
    collapsedPillsWrap: {
      marginTop: 18,
      gap: 8,
    },
    collapsedPill: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: bgSubtle,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: borderCol,
      opacity: 0.85,
    },
    collapsedPillLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: textCol,
    },
    collapsedPillValue: {
      fontSize: 12,
      color: textCol,
      fontWeight: '700',
    },
    collapsedHeaderCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: bgCard,
      borderRadius: 18,
      padding: 14,
      borderWidth: 1,
      borderColor: borderCol,
      marginBottom: 12,
    },
    collapsedHeaderEyebrow: {
      fontSize: 10,
      fontWeight: '800',
      color: textMuted,
      textTransform: 'uppercase',
    },
    collapsedHeaderTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: textCol,
      marginTop: 2,
    },
    editBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: textCol,
    },
    segmentedControl: {
      flexDirection: 'row',
      backgroundColor: bgSubtle,
      borderRadius: 14,
      padding: 4,
      marginVertical: 12,
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentBtnActive: {
      backgroundColor: primaryColor,
    },
    segmentBtnText: {
      fontSize: 13,
      fontWeight: '600',
      color: textMuted,
    },
    segmentBtnTextActive: {
      color: primaryText,
      fontWeight: '800',
    },
    daysSelectorCard: {
      backgroundColor: bgSubtle,
      borderRadius: 18,
      padding: 16,
      alignItems: 'center',
      marginVertical: 12,
      borderWidth: 1,
      borderColor: borderCol,
    },
    daysSelectorLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: textMuted,
      marginBottom: 12,
    },
    stepperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 20,
    },
    stepperBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: bgCard,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: borderCol,
    },
    stepperBtnText: {
      fontSize: 22,
      fontWeight: '800',
      color: textCol,
    },
    daysDisplayBox: {
      alignItems: 'center',
      minWidth: 80,
    },
    daysNumberText: {
      fontSize: 32,
      fontWeight: '900',
      color: textCol,
    },
    daysSubText: {
      fontSize: 12,
      color: textMuted,
      fontWeight: '600',
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 18,
      gap: 12,
    },
    clearBtn: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 14,
      backgroundColor: bgSubtle,
      borderWidth: 1,
      borderColor: borderCol,
    },
    clearBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: textMuted,
    },
    primaryNextBtn: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 16,
      backgroundColor: primaryColor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryNextBtnText: {
      fontSize: 15,
      fontWeight: '800',
      color: primaryText,
    },
    wizardBudgetSection: {
      marginVertical: 10,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: borderCol,
      backgroundColor: bgSubtle,
    },
    wizardSectionSubtitle: {
      fontSize: 13,
      fontWeight: '700',
      color: textCol,
      marginBottom: 8,
    },
    wizardBudgetModeRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 10,
    },
    wizardBudgetModeBtn: {
      flex: 1,
      paddingVertical: 9,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: borderCol,
      backgroundColor: bgCard,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wizardBudgetModeBtnActive: {
      backgroundColor: primaryColor,
      borderColor: primaryColor,
    },
    wizardBudgetModeBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: textMuted,
    },
    wizardBudgetModeBtnTextActive: {
      color: primaryText,
    },
    wizardBudgetInputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    wizardInputLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: textMuted,
      marginBottom: 4,
    },
    wizardBudgetTextInput: {
      backgroundColor: bgCard,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 9,
      fontSize: 13,
      fontWeight: '700',
      borderWidth: 1,
      borderColor: borderCol,
      color: textCol,
    },
    wizardBudgetPreviewBox: {
      marginTop: 2,
      paddingVertical: 4,
    },
    wizardBudgetPreviewText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#10B981',
    },
    interestChipsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginVertical: 10,
    },
    interestChip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 14,
      backgroundColor: bgSubtle,
      borderWidth: 1.5,
      borderColor: borderCol,
    },
    interestChipActive: {
      borderColor: primaryColor,
      backgroundColor: primaryColor,
    },
    interestChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: textMuted,
    },
    interestChipTextActive: {
      color: primaryText,
      fontWeight: '800',
    },
    spotsToolbar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    spotsToolbarLeft: {
      flex: 1,
    },
    spotsSubtitle: {
      fontSize: 12,
      color: textMuted,
      fontWeight: '600',
      marginTop: -4,
    },
    viewModeSwitcher: {
      flexDirection: 'row',
      backgroundColor: bgSubtle,
      borderRadius: 12,
      padding: 3,
      borderWidth: 1,
      borderColor: borderCol,
    },
    viewModeBtn: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
    },
    viewModeBtnActive: {
      backgroundColor: primaryColor,
    },
    viewModeBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: textMuted,
    },
    viewModeBtnTextActive: {
      color: primaryText,
    },
    mapCanvasContainer: {
      borderRadius: 18,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: borderCol,
      backgroundColor: bgSubtle,
      padding: 20,
      marginBottom: 16,
    },
    mapCanvasPlaceholder: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    mapCanvasIcon: {
      fontSize: 36,
      marginBottom: 8,
    },
    mapCanvasTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: textCol,
      marginBottom: 4,
    },
    mapCanvasCoords: {
      fontSize: 11,
      color: textMuted,
      marginBottom: 16,
    },
    mapPinsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      justifyContent: 'center',
    },
    mapPinBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
      backgroundColor: bgCard,
      borderWidth: 1,
      borderColor: borderCol,
    },
    mapPinBadgeActive: {
      borderColor: primaryColor,
      backgroundColor: isDark ? '#23252A' : '#F1F5F9',
    },
    mapPinText: {
      fontSize: 10,
      fontWeight: '700',
      color: textCol,
    },
    gridContainer: {
      marginBottom: 16,
    },
    categorySection: {
      marginBottom: 16,
    },
    categoryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    categoryTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: textCol,
    },
    categoryBadge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
      backgroundColor: isDark ? '#2A2D35' : '#E2E8F0',
    },
    categoryBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      color: textMuted,
    },
    seeAllText: {
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? '#A5B4FC' : '#4F46E5',
    },
    spotsTwoColumnGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: 10,
    },
    spotCard: {
      width: '48.5%',
      backgroundColor: bgSubtle,
      borderRadius: 16,
      overflow: 'hidden',
      borderWidth: 1.5,
      borderColor: borderCol,
      marginBottom: 6,
    },
    spotCardSelected: {
      borderColor: primaryColor,
    },
    spotImageWrap: {
      width: '100%',
      height: 110,
      position: 'relative',
    },
    spotImage: {
      width: '100%',
      height: '100%',
    },
    selectionCircle: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(0,0,0,0.4)',
      borderWidth: 1.5,
      borderColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    selectionCircleActive: {
      backgroundColor: primaryColor,
      borderColor: primaryColor,
    },
    checkmarkText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '900',
    },
    spotCardInfo: {
      padding: 10,
    },
    spotCardName: {
      fontSize: 13,
      fontWeight: '800',
      color: textCol,
    },
    spotCardSubtitle: {
      fontSize: 11,
      color: textMuted,
      marginTop: 2,
    },
    spotMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 6,
    },
    spotMetaLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    spotDetailsBtnBottom: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 8,
      backgroundColor: isDark ? '#2A2D35' : '#F1F5F9',
      borderWidth: 1,
      borderColor: isDark ? '#3E424D' : '#E2E8F0',
    },
    spotDetailsBtnBottomText: {
      fontSize: 10,
      fontWeight: '700',
      color: isDark ? '#E2E8F0' : '#475569',
    },
    spotRating: {
      fontSize: 11,
      fontWeight: '700',
      color: '#F59E0B',
    },
    spotDuration: {
      fontSize: 10,
      color: textMuted,
      fontWeight: '600',
    },
    continueStickyBtn: {
      backgroundColor: primaryColor,
      paddingVertical: 14,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: primaryColor,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
      marginTop: 8,
    },
    continueStickyBtnText: {
      color: primaryText,
      fontSize: 15,
      fontWeight: '800',
    },
    stayOptionsList: {
      flexDirection: 'column',
      gap: 10,
      marginBottom: 16,
    },
    stayOptionRowCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: bgSubtle,
      borderRadius: 18,
      padding: 12,
      borderWidth: 1.5,
      borderColor: borderCol,
      gap: 14,
    },
    stayOptionRowCardActive: {
      borderColor: '#2E7D5B',
      borderWidth: 2,
      backgroundColor: isDark ? 'rgba(46, 125, 91, 0.12)' : '#F0FDF4',
    },
    stayOptionIconContainer: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: 0.75,
    },
    hotelIconContainer: {
      backgroundColor: isDark ? 'rgba(168, 85, 247, 0.12)' : 'rgba(168, 85, 247, 0.08)',
    },
    airbnbIconContainer: {
      backgroundColor: isDark ? 'rgba(236, 72, 153, 0.12)' : 'rgba(236, 72, 153, 0.08)',
    },
    friendsIconContainer: {
      backgroundColor: isDark ? 'rgba(20, 184, 166, 0.12)' : 'rgba(20, 184, 166, 0.08)',
    },
    skipIconContainer: {
      backgroundColor: isDark ? '#23252A' : '#F1F5F9',
    },
    stayOptionIconText: {
      fontSize: 18,
    },
    hotelSearchContainer: {
      backgroundColor: isDark ? '#1C1D21' : '#F8FAFC',
      borderWidth: 1,
      borderColor: borderCol,
      borderRadius: 16,
      padding: 12,
      marginTop: 4,
      marginBottom: 10,
    },
    hotelSearchLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: textCol,
      marginBottom: 8,
    },
    hotelSearchInputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#121316' : '#FFFFFF',
      borderWidth: 1,
      borderColor: borderCol,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 8,
      marginBottom: 10,
    },
    hotelSearchInput: {
      flex: 1,
      fontSize: 13,
      color: textCol,
      padding: 0,
    },
    assignedHotelCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDark ? 'rgba(46, 125, 91, 0.15)' : '#F0FDF4',
      borderWidth: 1,
      borderColor: '#2E7D5B',
      borderRadius: 12,
      padding: 10,
      marginBottom: 8,
    },
    assignedHotelLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    assignedHotelName: {
      fontSize: 13,
      fontWeight: '700',
      color: textCol,
    },
    assignedHotelAddress: {
      fontSize: 11,
      color: textMuted,
      marginTop: 2,
    },
    assignedHotelBadge: {
      backgroundColor: '#2E7D5B',
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    assignedHotelBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    hotelSuggestionsList: {
      gap: 6,
    },
    hotelSuggestionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 8,
      borderRadius: 10,
      backgroundColor: isDark ? '#17181C' : '#FFFFFF',
      borderWidth: 1,
      borderColor: borderCol,
    },
    hotelSuggestionRowActive: {
      borderColor: '#2E7D5B',
      backgroundColor: isDark ? 'rgba(46, 125, 91, 0.1)' : '#F0FDF4',
    },
    hotelSuggestionName: {
      fontSize: 12,
      fontWeight: '700',
      color: textCol,
    },
    hotelSuggestionSub: {
      fontSize: 10,
      color: textMuted,
    },
    hotelSuggestionRating: {
      fontSize: 11,
      fontWeight: '700',
      color: '#EAB308',
      marginLeft: 6,
    },
    stayOptionRowTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: textCol,
    },
    stayOptionRowTextCol: {
      flexDirection: 'column',
      justifyContent: 'center',
    },
    stayOptionRowSub: {
      fontSize: 11,
      fontWeight: '500',
      color: textMuted,
      marginTop: 2,
    },
    stayOrDividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 4,
    },
    stayOrDividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: borderCol,
    },
    stayOrDividerText: {
      marginHorizontal: 12,
      fontSize: 11,
      fontWeight: '700',
      color: textMuted,
      letterSpacing: 1,
    },
    stayOptionsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: 10,
      marginBottom: 16,
    },
    stayOptionCard: {
      width: (SCREEN_WIDTH - 64 - 10) / 2,
      backgroundColor: bgSubtle,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1.5,
      borderColor: borderCol,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stayOptionCardActive: {
      borderColor: '#2E7D5B',
      borderWidth: 2,
      backgroundColor: isDark ? 'rgba(46, 125, 91, 0.12)' : '#F0FDF4',
    },
    stayOptionIcon: {
      fontSize: 26,
      marginBottom: 6,
    },
    stayOptionTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: textCol,
      textAlign: 'center',
    },
    confirmedStayCard: {
      flexDirection: 'row',
      backgroundColor: bgSubtle,
      borderRadius: 16,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: borderCol,
      marginBottom: 16,
      padding: 10,
      gap: 12,
    },
    confirmedStayImg: {
      width: 70,
      height: 70,
      borderRadius: 12,
    },
    confirmedStayInfo: {
      flex: 1,
      justifyContent: 'center',
    },
    confirmedStayHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    confirmedStayName: {
      fontSize: 14,
      fontWeight: '800',
      color: textCol,
      flex: 1,
    },
    confirmedStayBadge: {
      backgroundColor: isDark ? '#2A2D35' : '#E2E8F0',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      marginLeft: 6,
    },
    confirmedStayBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      color: textMuted,
    },
    confirmedStayAddress: {
      fontSize: 11,
      color: textMuted,
      marginTop: 2,
    },
    confirmedStayRating: {
      fontSize: 11,
      fontWeight: '700',
      color: '#F59E0B',
      marginTop: 4,
    },
    ticketCard: {
      backgroundColor: bgSubtle,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: borderCol,
      overflow: 'hidden',
      marginBottom: 16,
    },
    ticketHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
    },
    ticketEyebrow: {
      fontSize: 10,
      fontWeight: '800',
      color: primaryColor,
      letterSpacing: 0.8,
    },
    ticketDestTitle: {
      fontSize: 18,
      fontWeight: '900',
      color: textCol,
      marginTop: 2,
    },
    ticketLogoBadge: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: primaryColor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ticketLogoText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '900',
    },
    ticketDivider: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 20,
      backgroundColor: bgSubtle,
    },
    ticketNotchLeft: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: bgCard,
      marginLeft: -8,
      borderWidth: 1,
      borderColor: borderCol,
    },
    ticketDashedLine: {
      flex: 1,
      height: 1,
      borderWidth: 1,
      borderColor: borderCol,
      borderStyle: 'dashed',
    },
    ticketNotchRight: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: bgCard,
      marginRight: -8,
      borderWidth: 1,
      borderColor: borderCol,
    },
    ticketBody: {
      padding: 16,
      gap: 14,
    },
    ticketMetaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: borderCol,
    },
    ticketMetaLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: textMuted,
    },
    ticketMetaVal: {
      fontSize: 13,
      fontWeight: '800',
      color: textCol,
      marginTop: 2,
    },
    inviteLinkBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: bgCard,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderWidth: 1,
      borderColor: borderCol,
    },
    inviteLinkText: {
      flex: 1,
      fontSize: 12,
      color: textMuted,
      fontWeight: '500',
      marginRight: 8,
    },
    copyLinkBtn: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: primaryColor,
    },
    copyLinkText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    roleSelectorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    roleSelectorLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: textCol,
    },
    rolePillsWrap: {
      flexDirection: 'row',
      gap: 6,
    },
    rolePill: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 10,
      backgroundColor: bgCard,
      borderWidth: 1,
      borderColor: borderCol,
    },
    rolePillActive: {
      borderColor: primaryColor,
      backgroundColor: primaryColor,
    },
    rolePillText: {
      fontSize: 11,
      fontWeight: '700',
      color: textMuted,
    },
    rolePillTextActive: {
      color: primaryText,
      fontWeight: '800',
    },
    spotDetailsPill: {
      position: 'absolute',
      top: 8,
      left: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 10,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    spotDetailsPillText: {
      fontSize: 10,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    detailModalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      justifyContent: 'flex-end',
    },
    detailModalContent: {
      backgroundColor: bgCard,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      maxHeight: '85%',
      overflow: 'hidden',
    },
    detailImageContainer: {
      width: '100%',
      height: 220,
      position: 'relative',
    },
    detailImage: {
      width: '100%',
      height: '100%',
    },
    detailCloseBtn: {
      position: 'absolute',
      top: 16,
      right: 16,
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.3)',
      zIndex: 10,
    },
    detailCloseText: {
      fontSize: 16,
      color: '#FFFFFF',
      fontWeight: 'bold',
    },
    detailCategoryBadge: {
      position: 'absolute',
      bottom: 12,
      left: 16,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
    },
    detailCategoryText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
      letterSpacing: 0.5,
    },
    detailPhotoCounter: {
      position: 'absolute',
      bottom: 12,
      right: 16,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    detailPhotoCounterText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    detailThumbnailsRow: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 4,
      gap: 10,
    },
    detailThumbBtn: {
      width: 58,
      height: 42,
      borderRadius: 8,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: isDark ? '#2A2D35' : '#E2E8F0',
    },
    detailThumbBtnActive: {
      borderColor: '#0F172A',
      transform: [{ scale: 1.05 }],
    },
    detailThumbImg: {
      width: '100%',
      height: '100%',
    },
    detailBodyScroll: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 12,
    },
    detailTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: textCol,
      letterSpacing: -0.3,
      marginBottom: 8,
    },
    detailMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 14,
    },
    detailMetaItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    detailRatingText: {
      fontSize: 13,
      fontWeight: '700',
      color: isDark ? '#FBBF24' : '#D97706',
    },
    detailDurationText: {
      fontSize: 13,
      fontWeight: '600',
      color: textMuted,
    },
    detailAddressBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: bgSubtle,
      padding: 12,
      borderRadius: 14,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: borderCol,
    },
    detailAddressIcon: {
      fontSize: 15,
      marginRight: 8,
      marginTop: 1,
    },
    detailAddressText: {
      flex: 1,
      fontSize: 13,
      color: textCol,
      lineHeight: 18,
      fontWeight: '500',
    },
    detailDescSection: {
      marginBottom: 20,
    },
    detailDescHeader: {
      fontSize: 15,
      fontWeight: '700',
      color: textCol,
      marginBottom: 6,
    },
    detailDescText: {
      fontSize: 14,
      lineHeight: 22,
      color: textMuted,
    },
    detailFooter: {
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: borderCol,
      backgroundColor: bgCard,
    },
    detailToggleBtn: {
      backgroundColor: primaryColor,
      borderRadius: 16,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailToggleBtnSelected: {
      backgroundColor: isDark ? '#23252A' : '#E2E8F0',
      borderWidth: 1.5,
      borderColor: primaryColor,
    },
    detailToggleBtnText: {
      fontSize: 15,
      fontWeight: '800',
      color: primaryText,
    },
    detailToggleBtnTextSelected: {
      color: textCol,
    },
  });
}
