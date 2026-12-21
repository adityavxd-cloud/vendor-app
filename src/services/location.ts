import * as Location from 'expo-location';

import type { Coordinates, LocationSelection } from '@/types';

const delay = (ms = 650) => new Promise((resolve) => setTimeout(resolve, ms));

function clean(value?: string | null) {
  return value?.trim() || '';
}

function titleCase(value: string) {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}

export async function requestLocationPermission() {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return true;
  const requested = await Location.requestForegroundPermissionsAsync();
  return requested.granted;
}

export async function getDeviceLocation(): Promise<Coordinates | null> {
  const permitted = await requestLocationPermission();
  if (!permitted) return null;
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

export async function reverseGeocodeCoordinates(coordinates: Coordinates): Promise<LocationSelection | null> {
  try {
    const results = await Location.reverseGeocodeAsync(coordinates);
    const place = results[0];
    if (!place) return null;
    const city = clean(place.city) || clean(place.subregion) || clean(place.region) || 'Current Location';
    const locality = clean(place.district) || clean(place.subregion) || city;
    const state = clean(place.region) || 'Unknown State';
    const pincode = clean(place.postalCode) || '000000';
    return {
      id: `gps_${Date.now()}`,
      label: `${locality}, ${city}`,
      city: titleCase(city),
      state: titleCase(state),
      locality: titleCase(locality),
      pincode,
      country: clean(place.country) || 'India',
      coordinates,
      source: 'gps',
    };
  } catch {
    return null;
  }
}

export async function detectCurrentLocation(): Promise<LocationSelection | null> {
  const coordinates = await getDeviceLocation();
  if (!coordinates) return null;
  const place = await reverseGeocodeCoordinates(coordinates);
  if (place) return place;
  return {
    id: `gps_${Date.now()}`,
    label: `${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`,
    city: 'Current Location',
    state: 'Unknown State',
    locality: 'Current Location',
    pincode: '000000',
    country: 'India',
    coordinates,
    source: 'gps',
  };
}

export async function searchLocations(query: string): Promise<LocationSelection[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];
  await delay();
  try {
    const results = await Location.geocodeAsync(trimmed);
    const places = await Promise.all(
      results.slice(0, 5).map(async (result, index) => {
        const coordinates = { latitude: result.latitude, longitude: result.longitude };
        const reverse = await reverseGeocodeCoordinates(coordinates);
        return (
          reverse || {
            id: `search_${Date.now()}_${index}`,
            label: trimmed,
            city: trimmed,
            state: 'Unknown State',
            locality: trimmed,
            pincode: '000000',
            country: 'India',
            coordinates,
            source: 'search' as const,
          }
        );
      }),
    );
    return places;
  } catch {
    return [];
  }
}
