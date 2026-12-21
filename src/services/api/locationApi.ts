import { apiRequest, type ApiResult } from './apiClient';
import type { Coordinates, ServiceArea } from '@/types';

export const locationApi = {
  async updateCurrentLocation(input: { coordinates: Coordinates; online: boolean; consent: boolean }): Promise<ApiResult<{
    coordinates: Coordinates | null;
    online: boolean;
    consent: boolean;
    updatedAt: string | null;
  }>> {
    return apiRequest('PUT', '/location/current', {
      latitude: input.coordinates.latitude,
      longitude: input.coordinates.longitude,
      online: input.online,
      consent: input.consent,
    });
  },

  async getCurrentLocation(): Promise<ApiResult<{
    coordinates: Coordinates | null;
    online: boolean;
    consent: boolean;
    updatedAt: string | null;
  }>> {
    return apiRequest('GET', '/location/current');
  },

  async updateOnlineStatus(online: boolean): Promise<ApiResult<{ online: boolean }>> {
    return apiRequest('PUT', '/location/online-status', { online });
  },

  async updateServiceAreas(serviceAreas: ServiceArea[]): Promise<ApiResult<ServiceArea[]>> {
    return apiRequest('PUT', '/vendor/service-areas', {
      serviceAreas: serviceAreas.map((area) => ({
        label: area.label,
        city: area.city,
        state: area.state,
        locality: area.locality,
        pincode: area.pincode,
        country: area.country,
        coordinates: area.coordinates,
        source: area.source,
        radiusKm: area.radiusKm,
        isPrimary: area.isPrimary,
      })),
    });
  },
};
