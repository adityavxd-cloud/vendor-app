import { apiRequest, type ApiResult } from './apiClient';
import type { Booking, BookingStatus, EarningsTransaction, ServiceArea, VendorProfile } from '@/types';

export interface DashboardSummary {
  profile: VendorProfile;
  profileCompletion: number;
  services: { id: string; name: string }[];
  serviceAreas: ServiceArea[];
  isOnline: boolean;
  bookingStats: { total: number; pending: number; accepted: number; completed: number; cancelled: number };
  earnings: { total: number; availableBalance: number; transactions: EarningsTransaction[] };
  recentBookings: Booking[];
}

export const dashboardApi = {
  async getSummary(): Promise<ApiResult<DashboardSummary>> {
    return apiRequest('GET', '/dashboard/summary');
  },

  async listBookings(): Promise<ApiResult<Booking[]>> {
    return apiRequest('GET', '/dashboard/bookings');
  },

  async updateBookingStatus(id: string, status: BookingStatus): Promise<ApiResult<Booking>> {
    return apiRequest('PATCH', `/dashboard/bookings/${encodeURIComponent(id)}`, { status });
  },
};
