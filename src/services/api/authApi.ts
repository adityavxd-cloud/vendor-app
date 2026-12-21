import { apiRequest, type ApiResult } from './apiClient';
import type { AuthUser } from '@/types';

export interface AuthSession {
  user: {
    id: string;
    name: string;
    mobile?: string;
    email?: string;
    role: 'vendor';
    createdAt: string;
  };
  token: string;
  sessionToken: string;
}

function toAuthUser(session: AuthSession): AuthUser {
  return {
    id: session.user.id,
    name: session.user.name,
    mobile: session.user.mobile,
    email: session.user.email,
    role: 'vendor',
    sessionToken: session.token,
    createdAt: session.user.createdAt,
  };
}

export interface LoginChallenge {
  challengeId: string;
  expiresInMinutes?: number;
  maskedEmail?: string;
  devOtp?: string;
}

export const authApi = {
  async signup(input: { name: string; mobile: string; email: string; password: string }): Promise<ApiResult<AuthUser>> {
    const result = await apiRequest<AuthSession>('POST', '/auth/signup', input, { auth: false });
    return { success: result.success, data: result.data ? toAuthUser(result.data) : undefined, message: result.message, code: result.code };
  },

  // Step 1: verify email/password on the backend and trigger an email OTP.
  // Returns a challengeId — NO session token is issued at this stage.
  async login(credentials: { mobile?: string; email?: string; password: string }): Promise<ApiResult<LoginChallenge>> {
    return apiRequest('POST', '/auth/login', credentials, { auth: false });
  },

  // Completes login after OTP verification; returns the AuthUser session.
  async verifyLoginOtp(challengeId: string, otp: string): Promise<ApiResult<AuthUser>> {
    const result = await apiRequest<{ verified: boolean } & Partial<AuthSession>>('POST', '/auth/verify-otp', { challengeId, otp }, { auth: false });
    if (result.success && result.data?.user && result.data.sessionToken) {
      return {
        success: true,
        data: {
          id: result.data.user.id,
          name: result.data.user.name,
          mobile: result.data.user.mobile,
          email: result.data.user.email,
          role: 'vendor',
          sessionToken: result.data.sessionToken,
          createdAt: result.data.user.createdAt,
        },
        message: result.message,
      };
    }
    return { success: false, message: result.message, code: result.code };
  },

  async resendOtp(challengeId: string): Promise<ApiResult<LoginChallenge>> {
    return apiRequest('POST', '/auth/resend-otp', { challengeId }, { auth: false });
  },

  async sendOtp(input: { channel: 'sms' | 'email'; identifier: string; purpose: 'login' | 'signup' }): Promise<ApiResult<{ sent: boolean }>> {
    return apiRequest('POST', '/auth/send-otp', input, { auth: false });
  },

  async verifyOtp(input: { channel: 'sms' | 'email'; identifier: string; purpose: 'login' | 'signup'; otp: string }): Promise<ApiResult<{ verified: boolean } & Partial<AuthSession>>> {
    return apiRequest('POST', '/auth/verify-otp', input, { auth: false });
  },

  async forgotPassword(email: string): Promise<ApiResult<{ requested: boolean; devResetToken?: string }>> {
    return apiRequest('POST', '/auth/forgot-password', { email }, { auth: false });
  },

  async resetPassword(token: string, password: string): Promise<ApiResult<{ reset: boolean }>> {
    return apiRequest('POST', '/auth/reset-password', { token, password }, { auth: false });
  },

  async logout(): Promise<ApiResult<{ loggedOut: boolean }>> {
    return apiRequest('POST', '/auth/logout');
  },

  async me(): Promise<ApiResult<{ user: AuthSession['user'] }>> {
    return apiRequest('GET', '/auth/me');
  },
};
