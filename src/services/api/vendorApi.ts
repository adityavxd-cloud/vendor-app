import { apiRequest, fileUrl, type ApiResult } from './apiClient';
import type { ServiceArea, VendorDocument, VendorProfile } from '@/types';

interface BackendVendorProfile extends Omit<VendorProfile, 'profilePhotoUri' | 'panDocument' | 'aadhaarDocument' | 'serviceAreas'> {
  profilePhotoUri?: string;
  panDocument?: VendorDocument;
  aadhaarDocument?: VendorDocument;
  serviceAreas: (Omit<ServiceArea, 'id'> & { id?: string })[];
}

export function mapVendorProfile(raw: BackendVendorProfile): VendorProfile {
  return {
    ...raw,
    profilePhotoUri: fileUrl(raw.profilePhotoUri),
    panDocument: raw.panDocument ? { ...raw.panDocument, uri: fileUrl(raw.panDocument.uri) } : undefined,
    aadhaarDocument: raw.aadhaarDocument ? { ...raw.aadhaarDocument, uri: fileUrl(raw.aadhaarDocument.uri) } : undefined,
    serviceAreas: (raw.serviceAreas ?? []).map((area) => ({ ...area, id: area.id ?? `area_${Math.random().toString(36).slice(2, 8)}` })),
  };
}

export function toBackendProfile(profile: VendorProfile) {
  return {
    fullName: profile.fullName,
    dateOfBirth: profile.dateOfBirth,
    mobileNumber: profile.mobileNumber,
    emailAddress: profile.emailAddress,
    houseNumber: profile.houseNumber,
    street: profile.street,
    city: profile.city,
    state: profile.state,
    pincode: profile.pincode,
    panNumber: profile.panNumber,
    aadhaarNumber: profile.aadhaarNumber,
    accountHolderName: profile.accountHolderName,
    accountNumber: profile.accountNumber,
    ifscCode: profile.ifscCode,
    bankName: profile.bankName,
    workExperience: profile.workExperience,
    skills: profile.skills,
    previousWorkDetails: profile.previousWorkDetails,
    professionalDescription: profile.professionalDescription,
    services: profile.services,
    serviceAreas: profile.serviceAreas.map((area) => ({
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
  };
}

export const vendorApi = {
  async getProfile(): Promise<ApiResult<VendorProfile>> {
    const result = await apiRequest<BackendVendorProfile>('GET', '/vendor/profile');
    if (result.success && result.data) return { ...result, data: mapVendorProfile(result.data) };
    return result as ApiResult<VendorProfile>;
  },

  async updateProfile(profile: VendorProfile): Promise<ApiResult<VendorProfile>> {
    const result = await apiRequest<BackendVendorProfile>('PUT', '/vendor/profile', toBackendProfile(profile));
    if (result.success && result.data) return { ...result, data: mapVendorProfile(result.data) };
    return result as ApiResult<VendorProfile>;
  },
};
