import { create } from 'zustand';
import apiClient from '../api/client';
import { registerSessionReset } from './auth.store';
import { translate, useLanguageStore } from './language.store';
import { StopItem, TripDay, TripItinerary, useItineraryStore } from './itinerary.store';
import type { LinkedBookingsPayload } from '../utils/tripBookings';

export interface GlobalCity {
  id: string;
  name: string;
  country: string;
  region?: string;
  countryCode: string;
  code?: string;
  flag: string;
  lat: number;
  lng: number;
  spotsCount?: number;
  source?: string;
}

export interface DiscoveredSpot {
  id: string;
  name: string;
  city?: string;
  country?: string;
  category?: string;
  rating?: number;
  address?: string;
  description?: string;
  signatureDishes?: string[];
  checkInCount?: number;
  estimatedCost?: number;
  lat?: number;
  lng?: number;
  image?: string | null;
  source?: string;
  coordinates?: { lat: number; lng: number };
}

export interface LocationPhoto {
  url: string;
  source: 'USER_CONTRIBUTED' | 'LOCATE' | string;
  provider?: string | null;
  caption?: string;
  verifiedAt?: string | null;
}

export interface ResolvedLocationData {
  place: DiscoveredSpot & { placeKey?: string; photoOrigin?: string };
  photos: LocationPhoto[];
  userContributedPhotos: LocationPhoto[];
  locatePhotos: LocationPhoto[];
}

export interface FavoritePlace extends DiscoveredSpot {
  placeKey: string;
  imageUrl?: string | null;
}

export interface AnchorPointInput {
  title: string;
  dayNumber: number;
  time: string;
  durationMinutes?: number;
  lat?: number;
  lng?: number;
}

export interface CompletedPlanNotice {
  id: string;
  title: string;
  destinationCity: string;
}

export interface LaunchAiPlanInput {
  city: string;
  country?: string;
  daysCount: number;
  startDate: string;
  tripName?: string;
  budgetPerPerson: number;
  travelMode: 'solo' | 'group';
  travelersCount: number;
  tripPace: 'RELAXED' | 'BALANCED' | 'PACKED';
  vibes: string[];
  stayInfo: { name: string; address?: string; lat?: number; lng?: number; breakfastIncluded?: boolean } | null;
  hotelBreakfastIncluded?: boolean | null;
  linkedBookings?: LinkedBookingsPayload | null;
  selectedSpots: DiscoveredSpot[];
  anchorPoints: AnchorPointInput[];
  cityCoords: { lat: number; lng: number } | null;
  preferencesNote?: string;
  fallbackCatalogSpots?: DiscoveredSpot[];
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export function hydrateDaysForMapAndDb(
  rawDays: TripDay[],
  cityName: string,
  targetCityCoords?: { lat: number; lng: number } | null
): TripDay[] {
  return rawDays.map((day, dIdx) => {
    const items = (day.items || []).map((item, idx) => {
      const locCoords = item.location?.coordinates as { lat?: number; lng?: number } | undefined;
      const rawLat = Number(item.lat ?? item.coordinates?.lat ?? locCoords?.lat);
      const rawLng = Number(item.lng ?? item.coordinates?.lng ?? locCoords?.lng);
      const hasRawCoords = Number.isFinite(rawLat) && Number.isFinite(rawLng) && !(rawLat === 0 && rawLng === 0);
      const hasCenter =
        Boolean(targetCityCoords) &&
        Number.isFinite(Number(targetCityCoords?.lat)) &&
        Number.isFinite(Number(targetCityCoords?.lng));
      const outOfCityBounds =
        hasCenter &&
        hasRawCoords &&
        haversineKm(Number(targetCityCoords!.lat), Number(targetCityCoords!.lng), rawLat, rawLng) > 80;
      const angle = ((dIdx * 5 + idx) * 60 * Math.PI) / 180;
      const lat =
        hasRawCoords && !outOfCityBounds
          ? rawLat
          : hasCenter
          ? Number((Number(targetCityCoords!.lat) + Math.sin(angle) * 0.005).toFixed(5))
          : NaN;
      const lng =
        hasRawCoords && !outOfCityBounds
          ? rawLng
          : hasCenter
          ? Number((Number(targetCityCoords!.lng) + Math.cos(angle) * 0.005).toFixed(5))
          : NaN;
      const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
      const name = item.name || item.title || `Stop ${idx + 1}`;
      return {
        ...item,
        id: item.id || `stop-${dIdx + 1}-${idx + 1}`,
        name,
        title: item.title || name,
        category: item.category || 'Attraction',
        startTime: item.startTime || `${String(9 + idx * 2).padStart(2, '0')}:00`,
        ...(hasCoords
          ? {
              lat,
              lng,
              coordinates: { lat, lng },
              location: {
                name,
                address: item.address || cityName,
                coordinates: { lat, lng },
              },
            }
          : {}),
      } as StopItem;
    });

    let totalKm = 0;
    const enrichedItems = items.map((item, idx) => {
      if (item.transitToNext && Number(item.transitToNext.distanceKm) > 0) {
        totalKm += Number(item.transitToNext.distanceKm);
        return item;
      }
      const next = items[idx + 1];
      if (
        next &&
        Number.isFinite(Number(item.lat)) &&
        Number.isFinite(Number(item.lng)) &&
        Number.isFinite(Number(next.lat)) &&
        Number.isFinite(Number(next.lng))
      ) {
        const dist = Math.max(0.2, haversineKm(Number(item.lat), Number(item.lng), Number(next.lat), Number(next.lng)));
        const mins = Math.max(5, Math.round((dist / 28) * 60));
        totalKm += dist;
        return {
          ...item,
          transitToNext: {
            mode: dist <= 1.2 ? 'WALKING' : 'DRIVING',
            distanceKm: dist,
            durationMinutes: mins,
          },
        };
      }
      return item;
    });

    return {
      ...day,
      dayNumber: day.dayNumber || dIdx + 1,
      title:
        day.title ||
        (useLanguageStore.getState().language === 'vi'
          ? `Ngày ${day.dayNumber || dIdx + 1} · ${cityName}`
          : `Day ${day.dayNumber || dIdx + 1} · ${cityName}`),
      distanceKm: Number(day.distanceKm || totalKm.toFixed(1)),
      items: enrichedItems,
    };
  });
}

function normalizeItineraryTitle(rawTitle: string, cleanCity: string, daysCount: number): string {
  const defaultTitle = `${cleanCity} ${daysCount}-Day AI Trip`.trim();
  const base = String(rawTitle || '').trim();
  const chosen = base.length >= 2 ? base : defaultTitle.length >= 2 ? defaultTitle : 'Nomadix AI Trip';
  return chosen.length > 100 ? chosen.slice(0, 100).trim() : chosen;
}

export function resolveSpotImageUrl(spot?: {
  image?: string | null;
  imageUrl?: string | null;
  photoUrl?: string | null;
  photoUri?: string | null;
  category?: string;
}): string {
  const raw = String(spot?.image || spot?.imageUrl || spot?.photoUrl || spot?.photoUri || '').trim();
  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:image/')) return raw;
  const c = String(spot?.category || '').toLowerCase();
  if (c.includes('restaurant') || c.includes('food')) {
    return 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80';
  }
  if (c.includes('drink') || c.includes('cafe') || c.includes('coffee')) {
    return 'https://images.unsplash.com/photo-1511920170033-f8396924c348?w=800&q=80';
  }
  if (c.includes('beach') || c.includes('coast')) {
    return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80';
  }
  if (c.includes('nature') || c.includes('park')) {
    return 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80';
  }
  if (c.includes('museum') || c.includes('culture')) {
    return 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=800&q=80';
  }
  return 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=80';
}

function normalizeSpot(raw: Record<string, unknown>, idx: number): DiscoveredSpot {
  const lat = Number(raw.lat ?? (raw.coordinates as { lat?: number } | undefined)?.lat);
  const lng = Number(raw.lng ?? (raw.coordinates as { lng?: number } | undefined)?.lng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
  const category = raw.category ? String(raw.category) : 'Attraction';
  const rawImage = raw.image || raw.imageUrl || raw.photoUrl || raw.photoUri;
  const resolvedImage = resolveSpotImageUrl({ image: rawImage ? String(rawImage) : null, category });
  const rawCost = raw.estimatedCost ?? raw.estimatedCostVnd ?? raw.cost;
  const estimatedCost =
    rawCost !== undefined && rawCost !== null && Number.isFinite(Number(rawCost))
      ? Math.max(0, Number(rawCost))
      : undefined;
  return {
    id: String(raw.id || `spot-${idx + 1}`),
    name: String(raw.name || raw.title || 'Travel Stop'),
    category,
    rating: Number(raw.rating || 4.6),
    address: raw.address ? String(raw.address) : undefined,
    ...(estimatedCost !== undefined ? { estimatedCost } : {}),
    image: resolvedImage,
    ...(hasCoords ? { lat, lng, coordinates: { lat, lng } } : {}),
  };
}

interface PlacesState {
  cities: GlobalCity[];
  supportedCountries: Array<{ code: string; name: string; flag: string; citiesCount?: number }>;
  spots: DiscoveredSpot[];
  favoritePlaces: FavoritePlace[];
  isSearchingCities: boolean;
  isLoadingSpots: boolean;
  isPlanningAi: boolean;
  _savingPlanInStore: boolean;
  activePlanningCity: string;
  currentAppRoute: string;
  setCurrentAppRoute: (route: string) => void;
  agentProgress: { stage: string; label: string; progressPct: number; iteration: number } | null;
  error: string | null;
  completedPlanNotice: CompletedPlanNotice | null;
  planGenerationError: string | null;
  clearCompletedPlanNotice: () => void;
  clearPlanGenerationError: () => void;
  launchAndSaveAiPlan: (input: LaunchAiPlanInput) => Promise<TripItinerary | null>;
  searchGlobalCities: (query: string, limit?: number, country?: string) => Promise<GlobalCity[]>;
  fetchSupportedCountries: () => Promise<Array<{ code: string; name: string; flag: string; citiesCount?: number }>>;
  searchCitySpots: (city: string, query?: string, category?: string) => Promise<DiscoveredSpot[]>;
  fetchFavoritePlaces: (city?: string) => Promise<FavoritePlace[]>;
  toggleFavoritePlace: (place: Partial<FavoritePlace> & { name: string }) => Promise<{ favorited: boolean; favorites?: FavoritePlace[] } | null>;
  resolveLocationCard: (params: {
    name?: string;
    city?: string;
    lat?: number | null;
    lng?: number | null;
    fallbackPhotoUri?: string;
  }) => Promise<ResolvedLocationData>;
  generateMultiAgentPlan: (payload: {
    city: string;
    country?: string;
    daysCount: number;
    days?: number;
    budgetPerPerson?: number;
    travelMode?: 'solo' | 'group';
    tripPace?: string;
    travelersCount?: number;
    vibes?: string[];
    startDate?: string;
    stayInfo?: { name: string; address?: string; lat?: number; lng?: number; breakfastIncluded?: boolean } | null;
    hotelBreakfastIncluded?: boolean | null;
    linkedBookings?: LinkedBookingsPayload | null;
    selectedSpots?: DiscoveredSpot[];
    anchorPoints?: AnchorPointInput[];
    cityCoords?: { lat: number; lng: number } | null;
    preferencesNote?: string;
  }) => Promise<{
    days: TripDay[];
    source?: string;
    aiAgentMeta?: Record<string, unknown>;
    tripTitle?: string;
    survivalKit?: Record<string, unknown>;
    packingItems?: { title: string; category?: string }[];
  } | null>;
  resetPlaces: () => void;
}

export const usePlacesStore = create<PlacesState>((set, get) => ({
  cities: [],
  supportedCountries: [],
  spots: [],
  favoritePlaces: [],
  isSearchingCities: false,
  isLoadingSpots: false,
  isPlanningAi: false,
  _savingPlanInStore: false,
  activePlanningCity: '',
  currentAppRoute: '',
  setCurrentAppRoute: (route) => set({ currentAppRoute: String(route || '') }),
  agentProgress: null,
  error: null,
  completedPlanNotice: null,
  planGenerationError: null,
  clearCompletedPlanNotice: () => set({ completedPlanNotice: null }),
  clearPlanGenerationError: () => set({ planGenerationError: null }),

  resetPlaces: () =>
    set({
      cities: [],
      spots: [],
      favoritePlaces: [],
      isSearchingCities: false,
      isLoadingSpots: false,
      isPlanningAi: false,
      _savingPlanInStore: false,
      activePlanningCity: '',
      agentProgress: null,
      error: null,
      completedPlanNotice: null,
      planGenerationError: null,
    }),

  searchGlobalCities: async (query, limit = 20, country = '') => {
    set({ isSearchingCities: true });
    try {
      const res = (await apiClient.get('/places/cities', {
        params: {
          q: String(query || '').trim(),
          limit,
          ...(country && country !== 'ALL' ? { country } : {}),
        },
      })) as GlobalCity[] | { data?: GlobalCity[]; cities?: GlobalCity[] };
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.cities)
        ? res.cities
        : [];
      set({ cities: list, isSearchingCities: false });
      return list;
    } catch {
      set({ isSearchingCities: false });
      return get().cities;
    }
  },

  fetchSupportedCountries: async () => {
    try {
      const res = (await apiClient.get('/places/countries')) as
        | Array<{ code: string; name: string; flag: string; citiesCount?: number }>
        | { data?: Array<{ code: string; name: string; flag: string; citiesCount?: number }> };
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      if (list.length > 0) set({ supportedCountries: list });
      return list;
    } catch {
      return get().supportedCountries;
    }
  },

  searchCitySpots: async (city, query = '', category = 'all') => {
    set({ isLoadingSpots: true, error: null });
    try {
      const res = (await apiClient.get('/places/search', {
        params: {
          city: city.trim(),
          ...(query && query.trim() ? { query: query.trim() } : {}),
          ...(category && category !== 'all' ? { category } : {}),
        },
      })) as { places?: Record<string, unknown>[] } | Record<string, unknown>[];
      const rawList = Array.isArray(res) ? res : Array.isArray(res?.places) ? res.places : [];
      const list = rawList.map((item, idx) => ({
        ...normalizeSpot(item, idx),
        city: String(item.city || city.trim()),
        country: item.country ? String(item.country) : undefined,
        description: item.description ? String(item.description) : undefined,
        source: item.source ? String(item.source) : 'LOCATE',
        signatureDishes: Array.isArray(item.signatureDishes) ? (item.signatureDishes as string[]) : undefined,
      }));
      set({ spots: list, isLoadingSpots: false });
      return list;
    } catch (err: unknown) {
      set({ isLoadingSpots: false, error: (err as Error)?.message || 'Failed to search places' });
      return [];
    }
  },

  fetchFavoritePlaces: async (city = '') => {
    try {
      const res = (await apiClient.get('/places/favorites', {
        params: city ? { city } : undefined,
      })) as { favorites?: FavoritePlace[] } | FavoritePlace[];
      const list = Array.isArray(res) ? res : Array.isArray(res?.favorites) ? res.favorites : [];
      if (!city) {
        set({ favoritePlaces: list });
      }
      return list;
    } catch {
      return get().favoritePlaces || [];
    }
  },

  toggleFavoritePlace: async (placePayload) => {
    const name = String(placePayload?.name || '').trim();
    if (!name) return null;
    const norm = (v?: string) =>
      String(v || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    const placeKey =
      placePayload.placeKey || `${norm(placePayload.city || 'global') || 'global'}::${norm(name)}`;

    let nextFavorited = true;
    set((state) => {
      const exists = state.favoritePlaces.some(
        (f) => f.placeKey === placeKey || (placePayload.id && f.id === placePayload.id)
      );
      nextFavorited = !exists;
      const nextList = exists
        ? state.favoritePlaces.filter(
            (f) => f.placeKey !== placeKey && (!placePayload.id || f.id !== placePayload.id)
          )
        : [
            {
              id: placePayload.id || placeKey,
              placeKey,
              name,
              city: placePayload.city || '',
              country: placePayload.country || '',
              category: placePayload.category || 'Sights',
              address: placePayload.address || '',
              lat: placePayload.lat,
              lng: placePayload.lng,
              imageUrl: placePayload.imageUrl || placePayload.image || null,
              image: placePayload.imageUrl || placePayload.image || null,
              source: placePayload.source || 'LOCATE',
            },
            ...state.favoritePlaces,
          ];
      return { favoritePlaces: nextList };
    });

    try {
      const res = (await apiClient.post('/places/favorites/toggle', {
        ...placePayload,
        name,
        placeKey,
        imageUrl: placePayload.imageUrl || placePayload.image || null,
      })) as { favorited?: boolean; favorites?: FavoritePlace[] };
      if (Array.isArray(res?.favorites)) {
        set({ favoritePlaces: res.favorites });
      }
      return { favorited: typeof res?.favorited === 'boolean' ? res.favorited : nextFavorited, favorites: res?.favorites };
    } catch {
      return { favorited: nextFavorited };
    }
  },

  resolveLocationCard: async ({ name = '', city = '', lat = null, lng = null, fallbackPhotoUri = '' }) => {
    try {
      const res = (await apiClient.get('/places/resolve', {
        params: {
          name,
          city,
          ...(lat !== null && lat !== undefined ? { lat } : {}),
          ...(lng !== null && lng !== undefined ? { lng } : {}),
          ...(fallbackPhotoUri ? { photoUri: fallbackPhotoUri } : {}),
        },
      })) as ResolvedLocationData;
      return res;
    } catch {
      return {
        place: {
          id: `${city || 'global'}::${name || 'spot'}`,
          placeKey: `${city || 'global'}::${name || 'spot'}`,
          name: name || city || 'Location',
          city: city || '',
          lat: lat ?? undefined,
          lng: lng ?? undefined,
          image: fallbackPhotoUri || null,
          photoOrigin: 'LOCATE',
        },
        photos: fallbackPhotoUri
          ? [{ url: fallbackPhotoUri, source: 'LOCATE', caption: name || city }]
          : [],
        userContributedPhotos: [],
        locatePhotos: [],
      };
    }
  },

  generateMultiAgentPlan: async (payload) => {
    const activeLang = useLanguageStore.getState().language === 'vi' ? 'vi' : 'en';
    set({
      isPlanningAi: true,
      activePlanningCity: payload.city,
      agentProgress: {
        stage: 'SCOUT_RESEARCH',
        label: translate('loading.initialStage', activeLang, { city: payload.city }),
        progressPct: 10,
        iteration: 0,
      },
      error: null,
    });
    try {
      const canonicalPayload = {
        city: payload.city,
        ...(payload.country ? { country: payload.country } : {}),
        daysCount: Number(payload.daysCount ?? payload.days ?? 3),
        budgetPerPerson: Number(payload.budgetPerPerson ?? 3000000),
        travelMode: payload.travelMode || ((payload.travelersCount || 1) > 1 ? 'group' : 'solo'),
        travelersCount: Number(payload.travelersCount || 1),
        tripPace: payload.tripPace || 'BALANCED',
        vibes: Array.isArray(payload.vibes) && payload.vibes.length > 0 ? payload.vibes : ['Sights', 'Food'],
        ...(payload.startDate ? { startDate: payload.startDate } : {}),
        stayInfo: payload.stayInfo || null,
        language: activeLang,
        ...(typeof payload.hotelBreakfastIncluded === 'boolean'
          ? { hotelBreakfastIncluded: payload.hotelBreakfastIncluded }
          : {}),
        ...(payload.linkedBookings ? { linkedBookings: payload.linkedBookings } : {}),
        selectedSpots: (payload.selectedSpots || []).map((s) => ({
          id: s.id,
          name: s.name,
          category: s.category || 'Sights',
          lat: s.lat ?? s.coordinates?.lat,
          lng: s.lng ?? s.coordinates?.lng,
          address: s.address || payload.city,
          rating: s.rating || 4.6,
          image: s.image || null,
        })),
        anchorPoints: Array.isArray(payload.anchorPoints) ? payload.anchorPoints : [],
        ...(payload.cityCoords ? { cityCoords: payload.cityCoords } : {}),
        ...(payload.preferencesNote ? { preferencesNote: payload.preferencesNote } : {}),
      };

      let unwrapped: Record<string, unknown> | null = null;

      // Prefer async job queue with live multi-pass progress so deep reasoning never hits gateway timeouts
      try {
        const jobRes = (await apiClient.post('/places/multi-agent-plan/jobs', canonicalPayload, {
          timeout: 20000,
        })) as { jobId?: string; data?: { jobId?: string } };
        const jobId = jobRes?.jobId || jobRes?.data?.jobId;
        if (jobId) {
          for (let poll = 0; poll < 120; poll += 1) {
            await new Promise((r) => setTimeout(r, 1500));
            const pollRes = (await apiClient.get(`/places/multi-agent-plan/jobs/${encodeURIComponent(jobId)}`, {
              timeout: 15000,
            })) as {
              status?: string;
              currentStage?: string;
              stageLabel?: string;
              progressPct?: number;
              iteration?: number;
              result?: Record<string, unknown>;
              error?: { message?: string };
              data?: Record<string, unknown>;
            };
            const snap = pollRes?.status ? pollRes : (pollRes?.data as typeof pollRes) || {};
            if (snap.stageLabel) {
              set({
                agentProgress: {
                  stage: String(snap.currentStage || 'RUNNING'),
                  label: String(snap.stageLabel),
                  progressPct: Number(snap.progressPct || 25),
                  iteration: Number(snap.iteration || 0),
                },
              });
            }
            if (snap.status === 'COMPLETED' && snap.result) {
              unwrapped = snap.result;
              break;
            }
            if (snap.status === 'FAILED') {
              throw new Error(snap.error?.message || 'AI planner job failed');
            }
          }
        }
      } catch (jobErr) {
        const errInfo = jobErr as { status?: number; statusCode?: number };
        const statusNum = Number(errInfo?.statusCode ?? errInfo?.status ?? 0);
        // Fast-fail client validation / auth errors without retrying sync endpoint (keep 404/408/429 fallback intact)
        if (statusNum >= 400 && statusNum < 500 && statusNum !== 404 && statusNum !== 408 && statusNum !== 429) {
          throw jobErr;
        }
        // Fallback smoothly to synchronous high-timeout endpoint if /jobs route is unavailable
      }

      if (!unwrapped) {
        const res = (await apiClient.post('/places/multi-agent-plan', canonicalPayload, {
          timeout: 180000,
        })) as Record<string, unknown> & { data?: Record<string, unknown> };
        unwrapped = res?.days ? res : res?.data || res;
      }

      if (!get()._savingPlanInStore) {
        set({ isPlanningAi: false, activePlanningCity: '', agentProgress: null });
      }
      return {
        days: Array.isArray(unwrapped?.days) ? (unwrapped.days as TripDay[]) : [],
        source: String(unwrapped?.source || 'MULTI_AGENT_AI'),
        tripTitle: unwrapped?.tripTitle ? String(unwrapped.tripTitle) : undefined,
        survivalKit: (unwrapped?.survivalKit as Record<string, unknown>) || undefined,
        packingItems: Array.isArray(unwrapped?.packingItems)
          ? (unwrapped.packingItems as { title: string; category?: string }[])
          : undefined,
        aiAgentMeta: (unwrapped?.aiAgentMeta as Record<string, unknown>) || {
          source: unwrapped?.source || 'MULTI_AGENT_AI',
          budgetPlan: unwrapped?.budgetPlan,
          survivalKit: unwrapped?.survivalKit,
        },
      };
    } catch (err: unknown) {
      set({
        ...(get()._savingPlanInStore
          ? {}
          : { isPlanningAi: false, activePlanningCity: '', agentProgress: null }),
        error: (err as Error)?.message || 'AI planner timed out',
      });
      return null;
    }
  },

  launchAndSaveAiPlan: async (input) => {
    const cleanCity = String(input.city || '').trim() || 'Da Nang';
    const effectiveCountry = String(input.country || '').trim() || 'Worldwide';
    const daysCount = Math.max(1, Number(input.daysCount || 3));

    set({
      _savingPlanInStore: true,
      isPlanningAi: true,
      activePlanningCity: cleanCity,
      planGenerationError: null,
      completedPlanNotice: null,
      error: null,
      agentProgress: {
        stage: 'SCOUT_RESEARCH',
        label: translate('loading.initialStage', useLanguageStore.getState().language, { city: cleanCity }),
        progressPct: 10,
        iteration: 0,
      },
    });

    try {
      const aiRes = await get().generateMultiAgentPlan({
        city: cleanCity,
        country: effectiveCountry,
        daysCount,
        budgetPerPerson: input.budgetPerPerson,
        travelMode: input.travelMode,
        travelersCount: input.travelersCount,
        tripPace: input.tripPace,
        vibes: input.vibes,
        startDate: input.startDate,
        stayInfo: input.stayInfo,
        ...(typeof input.hotelBreakfastIncluded === 'boolean'
          ? { hotelBreakfastIncluded: input.hotelBreakfastIncluded }
          : {}),
        ...(input.linkedBookings ? { linkedBookings: input.linkedBookings } : {}),
        selectedSpots: input.selectedSpots,
        anchorPoints: input.anchorPoints,
        cityCoords: input.cityCoords,
        ...(input.preferencesNote ? { preferencesNote: input.preferencesNote } : {}),
      });

      const storeAiError = get().error;
      const hasValidAiDays = Boolean(aiRes?.days && aiRes.days.length > 0);

      const seenKeys = new Set<string>();
      const fallbackStopsSource: DiscoveredSpot[] = [];
      for (const sp of [...(input.selectedSpots || []), ...(input.fallbackCatalogSpots || get().spots || [])]) {
        if (!sp) continue;
        const key = String(sp.id || sp.name || '').toLowerCase().trim();
        if (!key || seenKeys.has(key)) continue;
        seenKeys.add(key);
        fallbackStopsSource.push(sp);
      }

      if (!hasValidAiDays && fallbackStopsSource.length === 0) {
        set({
          _savingPlanInStore: false,
          isPlanningAi: false,
          activePlanningCity: '',
          agentProgress: null,
          planGenerationError:
            storeAiError ||
            (useLanguageStore.getState().language === 'vi'
              ? `Không thể tạo lịch trình AI cho ${cleanCity}. Vui lòng kiểm tra kết nối hoặc chọn địa điểm rồi thử lại.`
              : `Could not generate an AI itinerary for ${cleanCity}. Please check your connection or select spots and retry.`),
        });
        return null;
      }

      const activeLangNow = useLanguageStore.getState().language;
      const isViNow = activeLangNow === 'vi';

      set({
        isPlanningAi: true,
        activePlanningCity: cleanCity,
        agentProgress: {
          stage: 'CONCIERGE_ENRICHMENT',
          label: isViNow
            ? `Đang lưu lịch trình & tọa độ bản đồ ${cleanCity}...`
            : `Saving your ${cleanCity} itinerary & map coordinates...`,
          progressPct: 97,
          iteration: 1,
        },
      });

      const endObj = new Date(input.startDate);
      endObj.setDate(endObj.getDate() + Math.max(0, daysCount - 1));

      const rawDays: TripDay[] = hasValidAiDays
        ? (aiRes!.days as TripDay[])
        : Array.from({ length: daysCount }, (_, dIdx) => ({
            dayNumber: dIdx + 1,
            title: isViNow
              ? `Ngày ${dIdx + 1} · Điểm nhấn ${cleanCity}`
              : `Day ${dIdx + 1} · ${cleanCity} Highlights`,
            items: fallbackStopsSource
              .filter((_, sIdx) => sIdx % daysCount === dIdx)
              .map((s) => ({
                id: s.id,
                name: s.name,
                category: s.category || (isViNow ? 'Tham quan' : 'Attraction'),
                lat: s.lat ?? s.coordinates?.lat,
                lng: s.lng ?? s.coordinates?.lng,
                coordinates:
                  s.coordinates ||
                  (s.lat !== undefined && s.lng !== undefined ? { lat: s.lat, lng: s.lng } : undefined),
                address: s.address || cleanCity,
              })),
          }));

      const hydratedDays = hydrateDaysForMapAndDb(rawDays, cleanCity, input.cityCoords);

      const aiPackingList = Array.isArray(aiRes?.packingItems)
        ? aiRes.packingItems.map((item, idx) => ({
            id: `pk-ai-${Date.now()}-${idx}`,
            name: item.title,
            title: item.title,
            category: item.category || 'Essentials',
            packed: false,
            checked: false,
          }))
        : [];

      const created = await useItineraryStore.getState().createTrip({
        title: normalizeItineraryTitle(input.tripName || aiRes?.tripTitle || '', cleanCity, daysCount),
        destinationCity: cleanCity,
        country: effectiveCountry,
        startDate: input.startDate,
        endDate: endObj.toISOString().slice(0, 10),
        daysCount,
        tripPace: input.tripPace,
        travelMode: input.travelMode,
        travelersCount: input.travelersCount,
        budgetPerPerson: input.budgetPerPerson,
        budget: {
          total: input.budgetPerPerson * Math.max(1, input.travelersCount),
          currency: 'VND',
        },
        days: hydratedDays,
        ...(input.linkedBookings ? { linkedBookings: input.linkedBookings } : {}),
        ...(aiPackingList.length > 0 ? { packingList: aiPackingList } : {}),
        aiAgentMeta: hasValidAiDays
          ? aiRes?.aiAgentMeta || { source: aiRes?.source || 'MULTI_AGENT_AI' }
          : {
              source: 'CLIENT_FALLBACK',
              ...(storeAiError ? { fallbackReason: storeAiError } : {}),
            },
      });

      if (!created) {
        const saveErr = useItineraryStore.getState().error;
        const isViErr = useLanguageStore.getState().language === 'vi';
        set({
          _savingPlanInStore: false,
          isPlanningAi: false,
          activePlanningCity: '',
          agentProgress: null,
          planGenerationError:
            saveErr ||
            (isViErr
              ? 'Không thể lưu lịch trình. Vui lòng kiểm tra phiên đăng nhập và thử lại.'
              : 'Could not save itinerary. Please check your session and try again.'),
        });
        return null;
      }

      const routeAtCompletion = get().currentAppRoute;
      set({
        _savingPlanInStore: false,
        isPlanningAi: false,
        activePlanningCity: '',
        agentProgress: null,
        completedPlanNotice:
          routeAtCompletion && routeAtCompletion !== '/plan'
            ? {
                id: created.id,
                title: created.title,
                destinationCity: created.destinationCity || cleanCity,
              }
            : null,
      });
      return created;
    } catch (err: unknown) {
      const isViErr = useLanguageStore.getState().language === 'vi';
      set({
        _savingPlanInStore: false,
        isPlanningAi: false,
        activePlanningCity: '',
        agentProgress: null,
        planGenerationError:
          (err as Error)?.message ||
          (isViErr ? 'Không thể tạo lịch trình AI.' : 'Failed to generate AI itinerary.'),
      });
      return null;
    }
  },
}));

registerSessionReset(() => usePlacesStore.getState().resetPlaces());
