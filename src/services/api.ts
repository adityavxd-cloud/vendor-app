import type { AuthUser, Booking, EarningsTransaction, LanguageCode } from '@/types';

const delay = (ms = 700) => new Promise((resolve) => setTimeout(resolve, ms));

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  message?: string;
  demoOtp?: string;
}

export const mockApi = {
  async sendMobileOtp(mobile: string): Promise<ApiResult<{ referenceId: string }>> {
    await delay();
    if (!/^[6-9]\d{9}$/.test(mobile)) return { success: false, message: 'Invalid mobile number' };
    return { success: true, data: { referenceId: `otp_${Date.now()}` }, demoOtp: '123456' };
  },

  async verifyMobileOtp(otp: string): Promise<ApiResult<{ verified: boolean }>> {
    await delay(500);
    return otp === '123456' ? { success: true, data: { verified: true } } : { success: false, message: 'Invalid OTP' };
  },

  async sendEmailOtp(email: string): Promise<ApiResult<{ referenceId: string }>> {
    await delay();
    return { success: true, data: { referenceId: `mail_${Date.now()}` }, demoOtp: '123456' };
  },

  async login(credentials: { mobile?: string; email?: string; password: string }): Promise<ApiResult<AuthUser>> {
    await delay(900);
    if (credentials.password.length < 6) return { success: false, message: 'Invalid credentials' };
    const identifier = credentials.mobile || credentials.email || 'vendor';
    return {
      success: true,
      data: {
        id: `vendor_${identifier.replace(/\W/g, '')}`,
        name: identifier.includes('@') ? identifier.split('@')[0] : 'Demo Vendor',
        mobile: credentials.mobile,
        email: credentials.email,
        role: 'vendor',
        sessionToken: `mock_session_${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
    };
  },

  async signup(input: { name: string; mobile: string; email: string; password: string }): Promise<ApiResult<AuthUser>> {
    await delay(900);
    return {
      success: true,
      data: {
        id: `vendor_${Date.now()}`,
        name: input.name,
        mobile: input.mobile,
        email: input.email,
        role: 'vendor',
        sessionToken: `mock_session_${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
    };
  },

  async resetPassword(email: string): Promise<ApiResult<{ sent: boolean }>> {
    await delay();
    return { success: true, data: { sent: true }, message: email };
  },

  async uploadDocument(documentType: 'pan' | 'aadhaar', uri: string): Promise<ApiResult<{ referenceId: string }>> {
    await delay(800);
    return { success: true, data: { referenceId: `${documentType}_${Date.now()}` } };
  },

  async updateVendorLocation(coordinates: { latitude: number; longitude: number }, online: boolean) {
    await delay(350);
    return { success: true, data: { coordinates, online, updatedAt: new Date().toISOString() } };
  },

  async getBookings(): Promise<ApiResult<Booking[]>> {
    await delay(600);
    return { success: true, data: [] };
  },

  async getEarnings(): Promise<ApiResult<EarningsTransaction[]>> {
    await delay(600);
    return { success: true, data: [] };
  },

  async changeLanguage(language: LanguageCode) {
    await delay(120);
    return { success: true, data: { language } };
  },
};
