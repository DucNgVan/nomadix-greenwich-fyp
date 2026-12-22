import { create } from 'zustand';
import apiClient from '../api/client';
import { registerSessionReset } from './auth.store';
import { TripDay } from './itinerary.store';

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

function normalizeSpot(raw: Record<string, unknown>, idx: number): DiscoveredSpot {
  const lat = Number(raw.lat ?? (raw.coordinates as { lat?: number } | undefined)?.lat);
  const lng = Number(raw.lng ?? (raw.coordinates as { lng?: number } | undefined)?.lng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
  return {
    id: String(raw.id || `spot-${idx + 1}`),
    name: String(raw.name || raw.title || 'Travel Stop'),
    category: raw.category ? String(raw.category) : 'Attraction',
    rating: Number(raw.rating || 4.6),
    address: raw.address ? String(raw.address) : undefined,
    image: raw.image ? String(raw.image) : null,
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
  activePlanningCity: string;
  currentAppRoute: string;
  setCurrentAppRoute: (route: string) => void;
  agentProgress: { stage: string; label: string; progressPct: number; iteration: number } | null;
  error: string | null;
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
    stayInfo?: { name: string; address?: string; lat?: number; lng?: number } | null;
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
  activePlanningCity: '',
  currentAppRoute: '',
  setCurrentAppRoute: (route) => set({ currentAppRoute: String(route || '') }),
  agentProgress: null,
  error: null,

  resetPlaces: () =>
    set({
      cities: [],
      spots: [],
      favoritePlaces: [],
      isSearchingCities: false,
      isLoadingSpots: false,
      isPlanningAi: false,
      activePlanningCity: '',
      agentProgress: null,
      error: null,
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
    set({
      isPlanningAi: true,
      activePlanningCity: payload.city,
      agentProgress: {
        stage: 'SCOUT_RESEARCH',
        label: `Launching deep AI research for ${payload.city}...`,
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
        if ((jobErr as { status?: number })?.status === 400) {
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

      set({ isPlanningAi: false, activePlanningCity: '', agentProgress: null });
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
        isPlanningAi: false,
        activePlanningCity: '',
        agentProgress: null,
        error: (err as Error)?.message || 'AI planner timed out',
      });
      return null;
    }
  },
}));

registerSessionReset(() => usePlacesStore.getState().resetPlaces());
