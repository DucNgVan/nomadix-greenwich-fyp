import { create } from 'zustand';
import apiClient from '../api/client';
import { translate, useLanguageStore } from './language.store';

export function resolveMobileSpotImage(place) {
  const raw = String(
    place?.image || place?.imageUrl || place?.photoUrl || place?.photoUri || ''
  ).trim();
  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:image/')) return raw;
  const c = String(place?.category || place?.categoryName || '').toLowerCase();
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

export const usePlacesStore = create((set, get) => ({
  places: [],
  favoritePlaces: [],
  globalCities: [],
  supportedCountries: [],
  isSearchingCities: false,
  selectedPlaceIds: new Set(),
  searchQuery: '',
  activeCategory: 'all',
  isLoading: false,
  error: null,
  aiPlan: null,
  multiAgentPlan: null,
  agentTrace: [],
  isGeneratingMultiAgent: false,
  activePlanningCity: '',
  agentProgress: null,
  ugcPlaces: [],
  localPlacesCache: {},
  lastTierMeta: null,

  togglePlaceSelection: (placeId) => {
    const current = new Set(get().selectedPlaceIds);
    if (current.has(placeId)) {
      current.delete(placeId);
    } else {
      current.add(placeId);
    }
    set({ selectedPlaceIds: current });
  },

  setActiveCategory: (activeCategory) => set({ activeCategory }),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  searchGlobalCities: async (query = '', limit = 20, { country = '' } = {}) => {
    set({ isSearchingCities: true });
    try {
      const response = await apiClient.get('/places/cities', {
        params: {
          q: String(query || '').trim(),
          limit,
          ...(country && country !== 'ALL' ? { country } : {}),
        },
      });
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
        ? response.data
        : [];
      set({ globalCities: list, isSearchingCities: false });
      return list;
    } catch {
      set({ isSearchingCities: false });
      return [];
    }
  },

  fetchSupportedCountries: async () => {
    try {
      const response = await apiClient.get('/places/countries');
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
        ? response.data
        : [];
      if (list.length > 0) {
        set({ supportedCountries: list });
      }
      return list;
    } catch {
      return get().supportedCountries || [];
    }
  },

  fetchPlaces: async (city, category = 'all', query = '') => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get('/places/search', {
        params: {
          city,
          category: category !== 'all' ? category : undefined,
          query: query && String(query).trim() ? String(query).trim() : undefined,
        },
      });
      const rawList = response.data || response || [];
      const places = (Array.isArray(rawList) ? rawList : []).map((p) => {
        const img = resolveMobileSpotImage(p);
        return { ...p, image: img, imageUrl: img };
      });
      set({ places, isLoading: false });
      return places;
    } catch (err) {
      set({
        error: err.response?.data?.error?.message || err.message || 'Failed to fetch places',
        isLoading: false,
      });
      return [];
    }
  },

  fetchFavoritePlaces: async (city = '') => {
    try {
      const res = await apiClient.get('/places/favorites', {
        params: city ? { city } : undefined,
      });
      const payload = res?.data?.favorites || res?.favorites || res?.data || [];
      const list = Array.isArray(payload) ? payload : [];
      if (!city) {
        set({ favoritePlaces: list });
      }
      return list;
    } catch (_) {
      return get().favoritePlaces || [];
    }
  },

  toggleFavoritePlace: async (placePayload) => {
    const name = String(placePayload?.name || placePayload?.title || '').trim();
    if (!name) return null;
    const norm = (v) =>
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
      const current = state.favoritePlaces || [];
      const exists = current.some(
        (f) => f.placeKey === placeKey || (placePayload.id && f.id === placePayload.id)
      );
      nextFavorited = !exists;
      const nextList = exists
        ? current.filter(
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
              lat: placePayload.lat ?? null,
              lng: placePayload.lng ?? null,
              imageUrl: placePayload.imageUrl || placePayload.image || null,
              image: placePayload.imageUrl || placePayload.image || null,
              source: placePayload.source || 'LOCATE',
            },
            ...current,
          ];
      return { favoritePlaces: nextList };
    });

    try {
      const res = await apiClient.post('/places/favorites/toggle', {
        ...placePayload,
        name,
        placeKey,
        imageUrl: placePayload.imageUrl || placePayload.image || null,
      });
      const data = res?.data?.data || res?.data || res;
      if (Array.isArray(data?.favorites)) {
        set({ favoritePlaces: data.favorites });
      }
      return data || { favorited: nextFavorited };
    } catch (_) {
      return { favorited: nextFavorited };
    }
  },

  resolveLocationCard: async ({ name = '', city = '', lat = null, lng = null, fallbackPhotoUri = '' } = {}) => {
    try {
      const res = await apiClient.get('/places/resolve', {
        params: {
          name,
          city,
          ...(lat !== null && lat !== undefined ? { lat } : {}),
          ...(lng !== null && lng !== undefined ? { lng } : {}),
          ...(fallbackPhotoUri ? { photoUri: fallbackPhotoUri } : {}),
        },
      });
      return res?.data?.data || res?.data || res;
    } catch (_) {
      return {
        place: {
          id: `${city || 'global'}::${name || 'spot'}`,
          name: name || city || 'Location',
          city: city || '',
          lat,
          lng,
          image: fallbackPhotoUri || null,
        },
        photos: fallbackPhotoUri
          ? [{ url: fallbackPhotoUri, source: 'LOCATE', caption: name || city }]
          : [],
        userContributedPhotos: [],
        locatePhotos: [],
      };
    }
  },

  generateAiPlan: async (durationDays = 2, customSelectedPlaces = null) => {
    const state = get();
    const selected =
      customSelectedPlaces && customSelectedPlaces.length > 0
        ? customSelectedPlaces
        : state.places.filter((p) => state.selectedPlaceIds.has(p.id));

    if (selected.length === 0) {
      return null;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.post('/places/ai-plan', {
        places: selected,
        durationDays,
      });
      const aiPlan = response.data || response;
      set({ aiPlan, isLoading: false });
      return aiPlan;
    } catch (err) {
      set({
        error: err.response?.data?.error?.message || err.message || 'Failed to generate AI plan',
        isLoading: false,
      });
      return null;
    }
  },

  generateMultiAgentPlan: async ({
    city = 'Da Nang',
    country = '',
    daysCount = 2,
    budgetPerPerson = 3000000,
    travelMode = 'solo',
    travelersCount = 1,
    tripPace = 'BALANCED',
    startDate,
    vibes = ['Sights', 'Food'],
    selectedSpots = [],
    anchorPoints = [],
    stayInfo = null,
    hotelBreakfastIncluded = null,
    linkedBookings = null,
    cityCoords = null,
    preferencesNote = '',
  } = {}) => {
    const activeLang = useLanguageStore.getState().language === 'vi' ? 'vi' : 'en';
    set({
      isGeneratingMultiAgent: true,
      activePlanningCity: city,
      agentProgress: {
        stage: 'SCOUT_RESEARCH',
        label: translate('loading.initialStage', activeLang, { city }),
        progressPct: 10,
        iteration: 0,
      },
      error: null,
    });
    const bodyPayload = {
      city,
      ...(country ? { country } : {}),
      daysCount,
      budgetPerPerson,
      travelMode,
      travelersCount,
      tripPace,
      ...(startDate ? { startDate } : {}),
      vibes,
      selectedSpots,
      anchorPoints,
      stayInfo,
      language: activeLang,
      ...(typeof hotelBreakfastIncluded === 'boolean' ? { hotelBreakfastIncluded } : {}),
      ...(linkedBookings && typeof linkedBookings === 'object' ? { linkedBookings } : {}),
      ...(cityCoords ? { cityCoords } : {}),
      preferencesNote,
    };

    try {
      let plan = null;

      try {
        const jobRes = await apiClient.post('/places/multi-agent-plan/jobs', bodyPayload, {
          timeout: 20000,
        });
        const jobId = jobRes?.data?.data?.jobId || jobRes?.data?.jobId || jobRes?.jobId;
        if (jobId) {
          for (let poll = 0; poll < 120; poll += 1) {
            await new Promise((r) => setTimeout(r, 1500));
            const pollRes = await apiClient.get(
              `/places/multi-agent-plan/jobs/${encodeURIComponent(jobId)}`,
              { timeout: 15000 }
            );
            const snap = pollRes?.data?.data || pollRes?.data || pollRes || {};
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
              plan = snap.result;
              break;
            }
            if (snap.status === 'FAILED') {
              throw new Error(snap.error?.message || 'Multi-Agent Planner job failed');
            }
          }
        }
      } catch (jobErr) {
        if (jobErr?.status === 400) {
          throw jobErr;
        }
      }

      if (!plan) {
        const response = await apiClient.post('/places/multi-agent-plan', bodyPayload, {
          timeout: 180000,
        });
        plan = response?.data?.data || response?.data || response;
      }

      set({
        multiAgentPlan: plan,
        agentTrace: Array.isArray(plan?.trace) ? plan.trace : [],
        isGeneratingMultiAgent: false,
        activePlanningCity: '',
        agentProgress: null,
      });
      return plan;
    } catch (err) {
      set({
        error: err?.message || 'Multi-Agent Planner could not generate itinerary',
        isGeneratingMultiAgent: false,
        activePlanningCity: '',
        agentProgress: null,
      });
      return null;
    }
  },

  clearSelection: () => set({ selectedPlaceIds: new Set() }),

  discoverPlacesTiered: async ({ city = 'Da Nang', category = 'all', query = '' } = {}) => {
    const cacheKey = `${String(city).toLowerCase()}:${String(category).toLowerCase()}`;
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get('/places/discover', {
        params: { city, category, query: query || undefined },
      });
      const places = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : [];
      const meta = response?.meta || null;
      set((state) => ({
        places,
        lastTierMeta: meta,
        localPlacesCache: { ...state.localPlacesCache, [cacheKey]: places },
        isLoading: false,
      }));
      return { places, meta };
    } catch (err) {
      // Offline-first local fallback
      const offlinePlaces = get().localPlacesCache[cacheKey] || get().ugcPlaces || [];
      set({
        places: offlinePlaces,
        isLoading: false,
        error: err?.message || null,
      });
      return { places: offlinePlaces, meta: { tierUsed: 'OFFLINE_LOCAL_CACHE', externalApiCalled: false } };
    }
  },

  createUgcPlace: (payload) => {
    const optimistic = {
      id: `ugc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: String(payload?.name || 'Hidden Gem').trim(),
      city: payload?.city || 'Da Nang',
      category: payload?.category || 'Sights',
      address: payload?.address || '',
      lat: Number(payload?.lat) || 0,
      lng: Number(payload?.lng) || 0,
      signatureDishes: Array.isArray(payload?.signatureDishes) ? payload.signatureDishes : [],
      authorName: payload?.authorName || 'Nomadix Explorer',
      checkInCount: 1,
      source: 'COMMUNITY_UGC',
    };

    set((state) => ({
      ugcPlaces: [optimistic, ...(state.ugcPlaces || [])],
      places: [optimistic, ...(state.places || [])],
    }));

    apiClient.post('/places/ugc', payload).catch(() => {});
    return optimistic;
  },

  cacheSelectedPlace: (place) => {
    if (!place?.name) return;
    apiClient.post('/places/cache-select', place).catch(() => {});
  },

  reset: () =>
    set({
      places: [],
      selectedPlaceIds: new Set(),
      searchQuery: '',
      activeCategory: 'all',
      isLoading: false,
      error: null,
      aiPlan: null,
      multiAgentPlan: null,
      agentTrace: [],
      isGeneratingMultiAgent: false,
      activePlanningCity: '',
    }),
}));
