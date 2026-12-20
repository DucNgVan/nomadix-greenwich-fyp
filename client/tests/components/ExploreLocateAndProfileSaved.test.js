import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import HomeScreen from '../../src/screens/home/HomeScreen';
import ProfileScreen from '../../src/screens/account/ProfileScreen';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useBookingStore } from '../../src/stores/booking.store';

describe('TDD RED: Mobile Explore (Plans | Locate + Photo Location Card) & Profile Saved/Liked + Wizard Favorites', () => {
  const sampleBlueprint = {
    id: 'bp-mob-loc-1',
    title: 'Da Nang Bridges & Beaches',
    destinationCity: 'Da Nang',
    country: 'Vietnam',
    totalDays: 2,
    stopCount: 3,
    totalDistanceKm: 12.5,
    tripPace: 'BALANCED',
    privacyLevel: 'PUBLIC_BLUEPRINT_SELECTED_PHOTOS',
    approvedPhotos: [
      {
        id: 'ph-dragon-1',
        photoUri: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/ugc/dragon.jpg',
        locationName: 'Dragon Bridge',
      },
    ],
    author: { id: 'au-1', displayName: 'Minh Anh', level: 3 },
    likesCount: 5,
    savesCount: 2,
    isLikedByMe: true,
    isSavedByMe: true,
    days: [{ dayNumber: 1, items: [{ id: 's1', name: 'Dragon Bridge', category: 'Sights' }] }],
  };

  const sampleLocatePlace = {
    id: 'plc-ba-na',
    name: 'Golden Bridge Ba Na',
    city: 'Da Nang',
    country: 'Vietnam',
    category: 'Sights',
    lat: 15.995,
    lng: 107.996,
    image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=600&q=80',
    source: 'LOCATE',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      user: { id: 'u-1', fullName: 'Nguyen Van Duc', email: 'duc@nomadix.app' },
      accessToken: 'tok',
      isGuest: false,
    });
    useBookingStore.setState({ bookedTickets: [], bookedHotels: [] });
    useBlueprintStore.setState({
      blueprints: [sampleBlueprint],
      savedBlueprintIds: ['bp-mob-loc-1'],
      likedBlueprintIds: ['bp-mob-loc-1'],
      fetchBlueprints: jest.fn().mockResolvedValue([sampleBlueprint]),
      toggleLikeBlueprint: jest.fn(),
      toggleSaveBlueprint: jest.fn(),
    });
    usePlacesStore.setState({
      places: [sampleLocatePlace],
      favoritePlaces: [sampleLocatePlace],
      fetchPlaces: jest.fn().mockResolvedValue([sampleLocatePlace]),
      fetchFavoritePlaces: jest.fn().mockResolvedValue([sampleLocatePlace]),
      toggleFavoritePlace: jest.fn().mockResolvedValue({ favorited: true }),
      resolveLocationCard: jest.fn().mockResolvedValue({
        place: sampleLocatePlace,
        photos: [
          {
            url: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/ugc/dragon.jpg',
            source: 'USER_CONTRIBUTED',
          },
        ],
      }),
    });
  });

  test('RED-LOC-MOB-01: Explore switches Saved tab out for [Plans | Locate], and tapping Blueprint photo opens LocationDetailModal with Favorite toggle', async () => {
    const { getByTestId, queryByTestId, getAllByText } = render(<HomeScreen />);

    expect(getByTestId('blueprint-tab-plans')).toBeTruthy();
    expect(getByTestId('blueprint-tab-locate')).toBeTruthy();
    expect(queryByTestId('blueprint-tab-saved')).toBeNull();

    // Tapping photo inside Blueprint opens Location Detail Card
    fireEvent.press(getByTestId('blueprint-photo-btn-bp-mob-loc-1-0'));
    await waitFor(() => expect(getByTestId('location-detail-modal')).toBeTruthy());
    expect(getByTestId('location-favorite-btn')).toBeTruthy();

    fireEvent.press(getByTestId('location-favorite-btn'));
    expect(usePlacesStore.getState().toggleFavoritePlace).toHaveBeenCalled();

    // Switch to Locate tab inside Explore
    fireEvent.press(getByTestId('blueprint-tab-locate'));
    await waitFor(() => expect(getByTestId('locate-place-card-plc-ba-na')).toBeTruthy());
    expect(getAllByText('Golden Bridge Ba Na').length).toBeGreaterThan(0);
  });

  test('RED-LOC-MOB-02: ProfileScreen houses Saved Plans, Liked Plans, and Saved Places via SavedAndFavoritesModal, and Wizard renders real saved places instead of mock pill', () => {
    const profileView = render(<ProfileScreen />);
    fireEvent.press(profileView.getByTestId('profile-menu-saved'));

    expect(profileView.getByTestId('subscreen-saved-favorites')).toBeTruthy();
    expect(profileView.getByTestId('saved-tab-plans')).toBeTruthy();
    expect(profileView.getByTestId('saved-tab-liked')).toBeTruthy();
    expect(profileView.getByTestId('saved-tab-places')).toBeTruthy();
    expect(profileView.getByText('Da Nang Bridges & Beaches')).toBeTruthy();

    fireEvent.press(profileView.getByTestId('saved-tab-places'));
    expect(profileView.getByText('Golden Bridge Ba Na')).toBeTruthy();

    const wizardView = render(
      <AccordionTripWizardModal visible={true} onClose={jest.fn()} onGenerateAiPlan={jest.fn()} />
    );
    expect(wizardView.getByTestId('wizard-saved-spots-section')).toBeTruthy();
    expect(wizardView.queryByText('1 spot pinned')).toBeNull();
  });
});
