import { create } from 'zustand';
import apiClient from '../api/client';

export const usePlacesStore = create((set, get) => ({
  places: [],
  favoritePlaces: [],
  globalCities: [],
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

  searchGlobalCities: async (query = '', limit = 12) => {
    set({ isSearchingCities: true });
    try {
      const response = await apiClient.get('/places/cities', {
        params: { q: String(query || '').trim(), limit },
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
      const places = response.data || response || [];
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
    cityCoords = null,
    preferencesNote = '',
  } = {}) => {
    set({ isGeneratingMultiAgent: true, activePlanningCity: city, error: null });
    try {
      const response = await apiClient.post(
        '/places/multi-agent-plan',
        {
          city,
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
          ...(cityCoords ? { cityCoords } : {}),
          preferencesNote,
        },
        { timeout: 55000 }
      );
      const plan = response?.data?.data || response?.data || response;
      set({
        multiAgentPlan: plan,
        agentTrace: Array.isArray(plan?.trace) ? plan.trace : [],
        isGeneratingMultiAgent: false,
        activePlanningCity: '',
      });
      return plan;
    } catch (err) {
      set({
        error: err?.message || 'Multi-Agent Planner could not generate itinerary',
        isGeneratingMultiAgent: false,
        activePlanningCity: '',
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
