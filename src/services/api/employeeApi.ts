import { apiRequest, API_BASE_URL, type ApiResult } from './apiClient';

export interface EmployeeProfileData {
  _id?: string;
  id?: string;
  status: 'draft' | 'pending' | 'active' | 'rejected' | 'inactive';
  fullName?: string;
  [key: string]: unknown;
}

export interface EmployeeDocumentItem {
  id: string;
  type: string;
  label?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote?: string;
  originalName?: string;
  uri: string;
  createdAt: string;
}

export type EmployeeMediaType = 'photo' | 'selfie' | 'intro_video' | 'short_dress' | 'long_dress' | 'bold_look' | 'attractive_look' | 'elegant_look' | 'natural_look';
export type MediaVisibility = 'private' | 'all_users' | 'vip_clients';

export interface EmployeeMediaItem {
  id: string;
  type: EmployeeMediaType;
  status: string;
  reviewNote?: string;
  durationSec?: number;
  visibleToClient: boolean;
  visibility?: MediaVisibility;
  originalName?: string;
  uri: string;
  createdAt: string;
}

export interface AudioItem {
  id: string;
  questionId: string;
  section: string;
  status: string;
  durationSec?: number;
  transcript?: string;
  uri: string;
  createdAt: string;
}

export interface ProfileProgress {
  profileStatus: string;
  completionPercent: number;
  sections: Record<string, { complete: boolean }>;
  pendingDocuments: { type: string; status: string }[];
  pendingVerifications: { type: string; status: string }[];
}

export interface TrainingAssignmentItem {
  id: string;
  status: 'assigned' | 'in_progress' | 'completed' | 'failed';
  program: {
    id: string; title: string; description?: string; language: 'en' | 'hi';
    mode: 'online' | 'offline'; trainerName?: string; schedule?: string;
    durationMin?: number; meetingLink?: string; location?: string;
  } | null;
  completedLessons: number;
  quizScore?: number;
  certificateIssued: boolean;
  completedAt?: string;
  attendance?: string | null;
}

export interface TrainingDetail {
  assignment: { id: string; status: string; completedLessonIds: string[]; quizScore?: number; certificateIssued: boolean; completedAt?: string };
  program: Record<string, unknown>;
  lessons: { id: string; title: string; type: 'video' | 'pdf' | 'audio' | 'text' | 'quiz' | 'acknowledgement'; order: number; content?: string; originalName?: string; mimeType?: string; uri?: string }[];
}

export interface ServerNotification {
  id: string;
  type: string;
  title: string;
  titleHi?: string;
  body: string;
  bodyHi?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export const DOCUMENT_TYPES = ['aadhaar_front', 'aadhaar_back', 'pan', 'pcc', 'medical', 'license', 'passport', 'other'] as const;
export const MEDIA_TYPES = ['photo', 'selfie', 'intro_video', 'short_dress', 'long_dress', 'bold_look', 'attractive_look', 'elegant_look', 'natural_look'] as const;

export const employeeApi = {
  async getProfile(): Promise<ApiResult<EmployeeProfileData>> {
    return apiRequest('GET', '/employee/profile');
  },

  async saveDraft(data: Record<string, unknown>): Promise<ApiResult<{ saved: boolean; status: string }>> {
    return apiRequest('PUT', '/employee/profile/draft', data);
  },

  async submit(): Promise<ApiResult<{ status: string }>> {
    return apiRequest('POST', '/employee/profile/submit');
  },

  async listDocuments(): Promise<ApiResult<EmployeeDocumentItem[]>> {
    return apiRequest('GET', '/employee/documents');
  },

  async uploadDocument(uri: string, type: string, label?: string): Promise<ApiResult<{ id: string; type: string; status: string }>> {
    const filename = uri.split('/').pop() || 'document.pdf';
    const ext = filename.split('.').pop()?.toLowerCase() || 'pdf';
    const mime = ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'application/pdf';
    const formData = new FormData();
    formData.append('document', { uri, name: filename, type: mime } as unknown as Blob);
    formData.append('type', type);
    if (label) formData.append('label', label);
    return apiRequest('POST', '/employee/documents', undefined, { formData });
  },

  async deleteDocument(id: string): Promise<ApiResult<{ deleted: boolean }>> {
    return apiRequest('DELETE', `/employee/documents/${id}`);
  },

  async listMedia(): Promise<ApiResult<EmployeeMediaItem[]>> {
    return apiRequest('GET', '/employee/media');
  },

  async uploadMedia(uri: string, type: EmployeeMediaType, options: { durationSec?: number; consentGiven: boolean; visibleToClient?: boolean; visibility?: MediaVisibility }): Promise<ApiResult<{ id: string; type: string }>> {
    const filename = uri.split('/').pop() || 'media.jpg';
    const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';
    const mime = ext === 'mp4' ? 'video/mp4' : ext === 'mov' ? 'video/quicktime' : ext === 'webm' ? 'video/webm' : ext === 'png' ? 'image/png' : 'image/jpeg';
    const formData = new FormData();
    formData.append('media', { uri, name: filename, type: mime } as unknown as Blob);
    formData.append('type', type);
    formData.append('consentGiven', options.consentGiven ? 'true' : 'false');
    if (options.durationSec !== undefined) formData.append('durationSec', String(options.durationSec));
    if (options.visibleToClient !== undefined) formData.append('visibleToClient', options.visibleToClient ? 'true' : 'false');
    if (options.visibility) formData.append('visibility', options.visibility);
    return apiRequest('POST', '/employee/media', undefined, { formData });
  },

  async updateMedia(id: string, visibility: MediaVisibility): Promise<ApiResult<{ visibleToClient: boolean; visibility: MediaVisibility }>> {
    return apiRequest('PATCH', `/employee/media/${id}`, { visibility });
  },

  async requestWithdrawal(amount: number, upiId?: string): Promise<ApiResult<{ id: string; status: string }>> {
    return apiRequest('POST', '/employee/withdrawals', { amount, upiId });
  },

  async listWithdrawals(): Promise<ApiResult<{ id: string; amount: number; upiId: string; status: string; note?: string; createdAt: string }[]>> {
    return apiRequest('GET', '/employee/withdrawals');
  },

  async deleteMedia(id: string): Promise<ApiResult<{ deleted: boolean }>> {
    return apiRequest('DELETE', `/employee/media/${id}`);
  },

  async listAudio(): Promise<ApiResult<AudioItem[]>> {
    return apiRequest('GET', '/employee/audio');
  },

  async uploadAudio(uri: string, questionId: string, section: string, options: { durationSec?: number; consentGiven: boolean; transcript?: string }): Promise<ApiResult<{ id: string; questionId: string }>> {
    const filename = uri.split('/').pop() || 'audio.m4a';
    const formData = new FormData();
    formData.append('audio', { uri, name: filename, type: 'audio/mp4' } as unknown as Blob);
    formData.append('questionId', questionId);
    formData.append('section', section);
    formData.append('consentGiven', options.consentGiven ? 'true' : 'false');
    if (options.durationSec !== undefined) formData.append('durationSec', String(options.durationSec));
    if (options.transcript) formData.append('transcript', options.transcript);
    return apiRequest('POST', '/employee/audio', undefined, { formData });
  },

  async getProgress(): Promise<ApiResult<ProfileProgress>> {
    return apiRequest('GET', '/employee/profile/progress');
  },

  // ---- Training ----
  async listTrainings(): Promise<ApiResult<TrainingAssignmentItem[]>> {
    return apiRequest('GET', '/employee/trainings');
  },

  async getTraining(id: string): Promise<ApiResult<TrainingDetail>> {
    return apiRequest('GET', `/employee/trainings/${id}`);
  },

  async completeLesson(assignmentId: string, lessonId: string, answerIndex?: number): Promise<ApiResult<{ completed: number; total: number; status: string }>> {
    return apiRequest('POST', `/employee/trainings/${assignmentId}/lessons/${lessonId}/complete`, { answerIndex });
  },

  async completeTraining(assignmentId: string): Promise<ApiResult<{ status: string; certificateIssued: boolean }>> {
    return apiRequest('POST', `/employee/trainings/${assignmentId}/complete`);
  },

  async getCertificate(assignmentId: string): Promise<ApiResult<{ certificateId: string; employeeName: string; programTitle: string; completedAt?: string; quizScore?: number }>> {
    return apiRequest('GET', `/employee/trainings/${assignmentId}/certificate`);
  },

  // ---- Notifications ----
  async listNotifications(): Promise<ApiResult<{ notifications: ServerNotification[]; unread: number }>> {
    return apiRequest('GET', '/employee/notifications');
  },

  async markNotificationRead(id: string): Promise<ApiResult<{ read: boolean }>> {
    return apiRequest('POST', `/employee/notifications/${id}/read`);
  },

  async markAllNotificationsRead(): Promise<ApiResult<{ read: boolean }>> {
    return apiRequest('POST', '/employee/notifications/read-all');
  },

  // ---- Location (consent-based, manual update only) ----
  async updateLocation(coordinates?: { latitude: number; longitude: number }, consent?: boolean): Promise<ApiResult<{ coordinates: { latitude: number; longitude: number } | null; consent: boolean; updatedAt: string | null }>> {
    return apiRequest('PUT', '/employee/location', {
      ...(coordinates ? { latitude: coordinates.latitude, longitude: coordinates.longitude } : {}),
      ...(consent !== undefined ? { consent } : {}),
    });
  },

  async getLocation(): Promise<ApiResult<{ consent: boolean; coordinates: { latitude: number; longitude: number } | null; updatedAt: string | null }>> {
    return apiRequest('GET', '/employee/location');
  },

  // ---- Attendance ----
  async checkIn(coords?: { latitude: number; longitude: number }): Promise<ApiResult<{ id: string; date: string; checkInAt: string }>> {
    return apiRequest('POST', '/employee/attendance/check-in', coords ?? {});
  },

  async checkOut(coords?: { latitude: number; longitude: number }): Promise<ApiResult<{ id: string; checkOutAt: string }>> {
    return apiRequest('POST', '/employee/attendance/check-out', coords ?? {});
  },

  async attendanceToday(): Promise<ApiResult<{ today: { id: string; date: string; checkInAt: string; checkOutAt?: string; status: string } | null; recent: { id: string; date: string; checkInAt: string; checkOutAt?: string; status: string }[] }>> {
    return apiRequest('GET', '/employee/attendance/today');
  },

  // ---- Custom questions (admin-managed, rendered in onboarding) ----
  async listQuestions(section?: string): Promise<ApiResult<CustomQuestion[]>> {
    return apiRequest('GET', `/employee/questions${section ? `?section=${section}` : ''}`);
  },

  async deleteAudio(id: string): Promise<ApiResult<{ deleted: boolean }>> {
    return apiRequest('DELETE', `/employee/audio/${id}`);
  },
};

export interface CustomQuestion {
  id: string; section: string; textEn: string; textHi: string; type: 'text' | 'multiline' | 'number' | 'choice';
  options: string[]; mandatory: boolean; order: number;
}

// Authenticated file URL helper for employee files (requires Bearer token).
export function employeeFileUrl(id: string): string {
  return `${API_BASE_URL.replace(/\/api$/, '')}/api/employee/files/${id}`;
}
