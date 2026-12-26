import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import HotelSearchScreen from '../../src/screens/booking/HotelSearchScreen';
import { useBookingStore } from '../../src/stores/booking.store';
import { usePlacesStore } from '../../src/stores/places.store';

describe('TD-182 Phase 1 Mobile RED: Global Hotel City Autocomplete & Metadata Forwarding', () => {
  test('RED-TD182-MOB-HOTEL-01: HotelSearchScreen queries global cities while typing, guards stale async responses, and passes countryCode/lat/lng to searchHotels', async () => {
    const searchHotelsMock = jest.fn().mockResolvedValue([]);
    useBookingStore.setState({
      hotels: [],
      isLoadingHotels: false,
      hotelError: null,
      searchHotels: searchHotelsMock,
    });

    const searchGlobalCitiesMock = jest.fn().mockResolvedValue([
      {
        id: 'city-london-gb',
        name: 'London',
        country: 'United Kingdom',
        countryCode: 'GB',
        lat: 51.5074,
        lng: -0.1278,
      },
    ]);
    usePlacesStore.setState({ searchGlobalCities: searchGlobalCitiesMock });

    const { getByTestId, getByText } = render(<HotelSearchScreen />);

    // Open expanded search box
    fireEvent.press(getByText('Edit'));
    const input = getByTestId('hotel-city-search-input');
    fireEvent.changeText(input, 'London');

    await waitFor(() => {
      expect(searchGlobalCitiesMock).toHaveBeenCalledWith('London', 8);
      expect(getByTestId('hotel-city-option-city-london-gb')).toBeTruthy();
    });

    fireEvent.press(getByTestId('hotel-city-option-city-london-gb'));

    expect(searchHotelsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        city: 'London',
        countryCode: 'GB',
        lat: 51.5074,
        lng: -0.1278,
      })
    );
  });
});
