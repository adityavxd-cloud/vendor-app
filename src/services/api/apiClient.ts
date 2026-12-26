import Constants from 'expo-constants';

import { loadAuthToken } from '@/services/storage';

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
}

function resolveBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');
  // Derive the dev machine IP from the Expo packager host so physical devices
  // can reach the backend on the same Wi-Fi network.
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    const port = process.env.EXPO_PUBLIC_API_PORT || '5001';
    return `http://${host}:${port}/api`;
  }
  return 'http://localhost:5001/api';
}

export const API_BASE_URL = resolveBaseUrl();

export function fileUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http')) return path;
  return `${API_BASE_URL.replace(/\/api$/, '')}${path}`;
}

interface RequestOptions {
  auth?: boolean;
  formData?: FormData;
}

export async function apiRequest<T>(method: string, path: string, body?: unknown, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  let payload: BodyInit | undefined;

  if (options.formData) {
    payload = options.formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  if (options.auth !== false) {
    const token = await loadAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { method, headers, body: payload, signal: controller.signal });
    const json = (await response.json().catch(() => null)) as ApiResult<T> | null;
    if (!json) return { success: false, message: `Request failed (${response.status})`, code: 'BAD_RESPONSE' };
    if (!response.ok && json.success !== false) {
      return { success: false, message: json.message || `Request failed (${response.status})`, code: json.code };
    }
    return json;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { success: false, message: 'Request timed out. Please check your connection and try again.', code: 'TIMEOUT' };
    }
    return { success: false, message: error instanceof Error ? error.message : 'Network error', code: 'NETWORK_ERROR' };
  } finally {
    clearTimeout(timeout);
  }
}

export function uploadFile<T>(path: string, fieldName: string, uri: string, extraFields: Record<string, string> = {}): Promise<ApiResult<T>> {
  const formData = new FormData();
  const filename = uri.split('/').pop() || 'upload.jpg';
  const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';
  const mime = ext === 'png' ? 'image/png' : ext === 'pdf' ? 'application/pdf' : 'image/jpeg';
  // React Native FormData file payload
  formData.append(fieldName, { uri, name: filename, type: mime } as unknown as Blob);
  for (const [key, value] of Object.entries(extraFields)) formData.append(key, value);
  return apiRequest<T>('POST', path, undefined, { formData });
}
