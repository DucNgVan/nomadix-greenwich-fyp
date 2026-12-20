import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ExplorePage from '../../src/pages/explore/ExplorePage';
import ProfilePage from '../../src/pages/profile/ProfilePage';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useGamificationStore } from '../../src/stores/gamification.store';

describe('TDD RED: Web Explore (Plans | Locate + Photo Location Modal) & Profile Saved/Liked Panels', () => {
  const sampleBp = {
    id: 'bp-web-loc-1',
    title: 'Kyoto Bamboo & Shrines',
    destinationCity: 'Kyoto',
    country: 'Japan',
    totalDays: 2,
    stopCount: 4,
    totalDistanceKm: 11.4,
    tripPace: 'RELAXED',
    privacyLevel: 'PUBLIC_BLUEPRINT_SELECTED_PHOTOS',
    approvedPhotos: [
      {
        id: 'p-kyoto-1',
        photoUri: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800',
        locationName: 'Fushimi Inari Shrine',
      },
    ],
    author: { id: 'au-w1', displayName: 'Minh Anh', level: 4, xp: 1600 },
    likesCount: 9,
    savesCount: 3,
    isLikedByMe: true,
    isSavedByMe: true,
    days: [{ dayNumber: 1, title: 'Day 1', items: [{ id: 'k1', name: 'Fushimi Inari Shrine' }] }],
  };

  const sampleLocate = {
    id: 'plc-fushimi',
    placeKey: 'kyoto::fushimi-inari-shrine',
    name: 'Fushimi Inari Shrine',
    city: 'Kyoto',
    country: 'Japan',
    category: 'Culture',
    lat: 34.9671,
    lng: 135.7727,
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800',
    source: 'LOCATE',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: { id: 'u-w1', fullName: 'Nguyen Van Duc', email: 'duc@nomadix.app' },
    });
    useGamificationStore.setState({
      level: 3,
      xp: 900,
      tripsCount: 4,
      checkinsCount: 2,
      earnedBadges: [],
      fetchProfile: vi.fn(),
    });
    useBlueprintStore.setState({
      blueprints: [sampleBp],
      savedBlueprintIds: ['bp-web-loc-1'],
      likedBlueprintIds: ['bp-web-loc-1'],
      isLoading: false,
      isForking: false,
      fetchBlueprints: vi.fn().mockResolvedValue([sampleBp]),
      toggleLikeBlueprint: vi.fn(),
      toggleSaveBlueprint: vi.fn(),
      forkBlueprint: vi.fn(),
    });
    usePlacesStore.setState({
      spots: [sampleLocate],
      favoritePlaces: [sampleLocate],
      searchCitySpots: vi.fn().mockResolvedValue([sampleLocate]),
      fetchFavoritePlaces: vi.fn().mockResolvedValue([sampleLocate]),
      toggleFavoritePlace: vi.fn().mockResolvedValue({ favorited: true }),
      resolveLocationCard: vi.fn().mockResolvedValue({
        place: sampleLocate,
        photos: [
          {
            url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800',
            source: 'USER_CONTRIBUTED',
          },
        ],
      }),
    });
  });

  it('RED-LOC-WEB-01: ExplorePage switches to [Plans | Locate] tabs, opens LocationDetailModal when clicking blueprint photo, and searches/favorites places in Locate tab', async () => {
    render(
      <MemoryRouter>
        <ExplorePage />
      </MemoryRouter>
    );

    expect(screen.getByTestId('web-explore-tab-plans')).toBeInTheDocument();
    expect(screen.getByTestId('web-explore-tab-locate')).toBeInTheDocument();
    expect(screen.queryByTestId('web-explore-tab-saved')).toBeNull();

    // Clicking Blueprint photo opens LocationDetailModal
    fireEvent.click(screen.getByTestId('web-blueprint-photo-btn-bp-web-loc-1-0'));
    await waitFor(() =>
      expect(screen.getByTestId('web-location-detail-modal')).toBeInTheDocument()
    );
    expect(screen.getByTestId('web-location-favorite-btn')).toBeInTheDocument();

    // Switching to Locate renders Locate spots with Favorite toggle
    fireEvent.click(screen.getByTestId('web-explore-tab-locate'));
    await waitFor(() =>
      expect(screen.getByTestId('web-locate-place-card-plc-fushimi')).toBeInTheDocument()
    );
    fireEvent.click(screen.getByTestId('web-locate-favorite-btn-plc-fushimi'));
    expect(usePlacesStore.getState().toggleFavoritePlace).toHaveBeenCalled();
  });

  it('RED-LOC-WEB-02: ProfilePage renders Saved & Favorites accordion containing Saved Plans, Liked Plans, and Saved Places tabs', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('web-profile-open-saved'));
    expect(screen.getByTestId('web-profile-panel-saved')).toBeInTheDocument();
    expect(screen.getByTestId('web-saved-tab-plans')).toBeInTheDocument();
    expect(screen.getByTestId('web-saved-tab-liked')).toBeInTheDocument();
    expect(screen.getByTestId('web-saved-tab-places')).toBeInTheDocument();
    expect(screen.getByText('Kyoto Bamboo & Shrines')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('web-saved-tab-places'));
    expect(screen.getByText('Fushimi Inari Shrine')).toBeInTheDocument();
  });
});
