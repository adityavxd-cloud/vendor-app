import { apiRequest, type ApiResult } from './apiClient';
import type { ServiceArea } from '@/types';
import { serviceCategories } from '@/constants/data';

export interface ServiceItem {
  id: string;
  name: string;
  description?: string;
  category?: string;
  price?: number;
  arrivalOptions?: number[];
  ratingAvg?: number;
  reviewCount?: number;
}

export const servicesApi = {
  async list(): Promise<ApiResult<ServiceItem[]>> {
    return apiRequest('GET', '/services');
  },

  async getMine(): Promise<ApiResult<string[]>> {
    return apiRequest('GET', '/services/mine');
  },

  async updateMine(serviceIds: string[]): Promise<ApiResult<string[]>> {
    return apiRequest('PUT', '/services/mine', { serviceIds });
  },

  async addReview(serviceId: string, rating: number, comment?: string): Promise<ApiResult<{ ratingAvg: number; reviewCount: number }>> {
    return apiRequest('POST', `/services/${serviceId}/reviews`, { rating, comment });
  },

  async listReviews(serviceId: string): Promise<ApiResult<{ id: string; rating: number; comment: string; reviewer: string; createdAt: string }[]>> {
    return apiRequest('GET', `/services/${serviceId}/reviews`);
  },
};

export function serviceName(id: string): string {
  return serviceCategories.find((s) => s.id === id)?.name ?? id;
}

export type { ServiceArea };
