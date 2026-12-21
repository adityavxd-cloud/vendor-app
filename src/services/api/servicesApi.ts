import { apiRequest, type ApiResult } from './apiClient';
import type { ServiceArea } from '@/types';
import { serviceCategories } from '@/constants/data';

export interface ServiceItem {
  id: string;
  name: string;
  description?: string;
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
};

export function serviceName(id: string): string {
  return serviceCategories.find((s) => s.id === id)?.name ?? id;
}

export type { ServiceArea };
