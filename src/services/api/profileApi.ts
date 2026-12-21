import { uploadFile, type ApiResult } from './apiClient';

export const profileApi = {
  async uploadPhoto(uri: string): Promise<ApiResult<{ profilePhotoUri: string }>> {
    return uploadFile('/vendor/profile/photo', 'photo', uri);
  },

  async uploadDocument(documentType: 'pan' | 'aadhaar', uri: string, name?: string): Promise<ApiResult<{ referenceId: string; uri?: string }>> {
    return uploadFile('/vendor/documents', 'document', uri, { documentType, name: name ?? '' });
  },
};
