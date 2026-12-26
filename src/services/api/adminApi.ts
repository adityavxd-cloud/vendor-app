import { apiRequest, type ApiResult } from './apiClient';

export interface AdminStats {
  totalEmployees: number;
  pendingApplications: number;
  approvedEmployees: number;
  rejectedApplications: number;
  inactiveProfiles: number;
  pccPending: number;
  medicalPending: number;
  documentsPending: number;
}

export interface AdminEmployeeListItem {
  id: string;
  userId: string;
  name?: string;
  email?: string;
  mobile?: string;
  status: string;
  submittedAt?: string;
  createdAt: string;
  pccStatus: string;
  medicalStatus: string;
}

export interface AdminEmployeeDetail {
  profile: Record<string, unknown> & { status: string; user?: { name?: string; email?: string; mobile?: string } };
  documents: (Record<string, unknown> & { id: string; type: string; status: string; uri: string })[];
  media: (Record<string, unknown> & { id: string; type: string; status: string; uri: string })[];
  audio: (Record<string, unknown> & { id: string; questionId: string; uri: string })[];
  verifications: (Record<string, unknown> & { id: string; type: string; status: string })[];
}

export interface AuditLogItem {
  _id: string;
  actor?: string;
  actorRole?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

export const adminApi = {
  async stats(): Promise<ApiResult<AdminStats>> {
    return apiRequest('GET', '/admin/stats');
  },

  async listEmployees(params: { status?: string; search?: string; verification?: string } = {}): Promise<ApiResult<{ employees: AdminEmployeeListItem[]; total: number }>> {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.verification) qs.set('verification', params.verification);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest('GET', `/admin/employees${suffix}`);
  },

  async getEmployee(id: string): Promise<ApiResult<AdminEmployeeDetail>> {
    return apiRequest('GET', `/admin/employees/${id}`);
  },

  async getEmployeeLocation(id: string): Promise<ApiResult<{ employee: string; consent: boolean; coordinates: { latitude: number; longitude: number } | null; updatedAt: string | null }>> {
    return apiRequest('GET', `/admin/employees/${id}/location`);
  },

  async updateStatus(id: string, status: string, note?: string): Promise<ApiResult<{ status: string }>> {
    return apiRequest('PATCH', `/admin/employees/${id}/status`, { status, note });
  },

  async reviewDocument(id: string, status: 'approved' | 'rejected', note?: string): Promise<ApiResult<{ id: string; status: string }>> {
    return apiRequest('POST', `/admin/documents/${id}/review`, { status, note });
  },

  async reviewVerification(id: string, status: 'approved' | 'rejected', note?: string): Promise<ApiResult<{ id: string; status: string }>> {
    return apiRequest('POST', `/admin/verifications/${id}/review`, { status, note });
  },

  async reviewMedia(id: string, status: 'approved' | 'rejected', note?: string): Promise<ApiResult<{ id: string; status: string }>> {
    return apiRequest('POST', `/admin/media/${id}/review`, { status, note });
  },

  async auditLogs(limit = 100): Promise<ApiResult<AuditLogItem[]>> {
    return apiRequest('GET', `/admin/audit-logs?limit=${limit}`);
  },

  // ---- Training management ----
  async listTrainings(): Promise<ApiResult<TrainingProgramItem[]>> {
    return apiRequest('GET', '/admin/trainings');
  },

  async createTraining(input: Record<string, unknown>): Promise<ApiResult<{ id: string }>> {
    return apiRequest('POST', '/admin/trainings', input);
  },

  async updateTraining(id: string, input: Record<string, unknown>): Promise<ApiResult<{ id: string }>> {
    return apiRequest('PUT', `/admin/trainings/${id}`, input);
  },

  async addLesson(programId: string, input: { title: string; type: string; order?: number; content?: string; quiz?: unknown }, fileUri?: string): Promise<ApiResult<{ id: string }>> {
    if (fileUri) {
      const filename = fileUri.split('/').pop() || 'file';
      const ext = filename.split('.').pop()?.toLowerCase() || '';
      const mime = ext === 'pdf' ? 'application/pdf' : ext === 'mp4' ? 'video/mp4' : ext === 'mov' ? 'video/quicktime' : ext === 'mp3' ? 'audio/mpeg' : ext === 'm4a' ? 'audio/mp4' : ext === 'png' ? 'image/png' : 'image/jpeg';
      const formData = new FormData();
      formData.append('file', { uri: fileUri, name: filename, type: mime } as unknown as Blob);
      formData.append('title', input.title);
      formData.append('type', input.type);
      if (input.order !== undefined) formData.append('order', String(input.order));
      if (input.content) formData.append('content', input.content);
      if (input.quiz) formData.append('quiz', JSON.stringify(input.quiz));
      return apiRequest('POST', `/admin/trainings/${programId}/lessons`, undefined, { formData });
    }
    return apiRequest('POST', `/admin/trainings/${programId}/lessons`, input);
  },

  async listLessons(programId: string): Promise<ApiResult<LessonItem[]>> {
    return apiRequest('GET', `/admin/trainings/${programId}/lessons`);
  },

  async deleteLesson(programId: string, lessonId: string): Promise<ApiResult<{ deleted: boolean }>> {
    return apiRequest('DELETE', `/admin/trainings/${programId}/lessons/${lessonId}`);
  },

  async assignTraining(programId: string, userIds?: string[], all = false, categories?: string[]): Promise<ApiResult<{ assigned: number }>> {
    if (all) return apiRequest('POST', `/admin/trainings/${programId}/assign`, { all: true });
    if (categories?.length) return apiRequest('POST', `/admin/trainings/${programId}/assign`, { categories });
    return apiRequest('POST', `/admin/trainings/${programId}/assign`, { userIds });
  },

  async trainingReport(programId: string): Promise<ApiResult<{ program: Record<string, unknown>; generatedAt: string; rows: Record<string, unknown>[] }>> {
    return apiRequest('GET', `/admin/trainings/${programId}/report`);
  },

  // ---- Withdrawals ----
  async listWithdrawals(status?: string): Promise<ApiResult<WithdrawalItem[]>> {
    return apiRequest('GET', `/admin/withdrawals${status ? `?status=${status}` : ''}`);
  },

  async reviewWithdrawal(id: string, status: 'approved' | 'rejected' | 'paid', note?: string): Promise<ApiResult<{ status: string }>> {
    return apiRequest('PATCH', `/admin/withdrawals/${id}`, { status, note });
  },

  async trainingProgress(programId: string): Promise<ApiResult<TrainingProgressItem[]>> {
    return apiRequest('GET', `/admin/trainings/${programId}/progress`);
  },

  async reviewAssignment(id: string, patch: { attendance?: string; status?: string }): Promise<ApiResult<{ status: string; attendance?: string }>> {
    return apiRequest('PATCH', `/admin/training-assignments/${id}`, patch);
  },

  // ---- Service catalog management ----
  async listServices(): Promise<ApiResult<ServiceItem[]>> {
    return apiRequest('GET', '/admin/services');
  },

  async createService(input: { name: string; description?: string; category?: string; price?: number; arrivalOptions?: number[] }): Promise<ApiResult<{ id: string }>> {
    return apiRequest('POST', '/admin/services', input);
  },

  async updateService(id: string, input: Partial<{ name: string; description: string; category: string; price: number; arrivalOptions: number[]; isActive: boolean }>): Promise<ApiResult<{ id: string }>> {
    return apiRequest('PUT', `/admin/services/${id}`, input);
  },

  async deleteService(id: string): Promise<ApiResult<{ id: string; isActive: boolean }>> {
    return apiRequest('DELETE', `/admin/services/${id}`);
  },

  // ---- Attendance ----
  async listAttendance(params: { employee?: string; from?: string; to?: string } = {}): Promise<ApiResult<AttendanceItem[]>> {
    const qs = new URLSearchParams();
    if (params.employee) qs.set('employee', params.employee);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest('GET', `/admin/attendance${suffix}`);
  },

  // ---- Employee service assignment ----
  async updateEmployeeServices(employeeId: string, serviceIds: string[]): Promise<ApiResult<{ assignedServices: string[] }>> {
    return apiRequest('PATCH', `/admin/employees/${employeeId}/services`, { serviceIds });
  },

  // ---- Questionnaire management ----
  async listQuestions(): Promise<ApiResult<QuestionItem[]>> {
    return apiRequest('GET', '/admin/questions');
  },

  async createQuestion(input: { section: string; textEn: string; textHi?: string; type?: string; options?: string[]; mandatory?: boolean; order?: number }): Promise<ApiResult<{ id: string }>> {
    return apiRequest('POST', '/admin/questions', input);
  },

  async updateQuestion(id: string, input: Partial<{ section: string; textEn: string; textHi: string; type: string; options: string[]; mandatory: boolean; order: number; isActive: boolean }>): Promise<ApiResult<{ id: string }>> {
    return apiRequest('PUT', `/admin/questions/${id}`, input);
  },

  async deleteQuestion(id: string): Promise<ApiResult<{ id: string; isActive: boolean }>> {
    return apiRequest('DELETE', `/admin/questions/${id}`);
  },

  // ---- Announcements ----
  async sendAnnouncement(input: { title: string; titleHi?: string; body: string; bodyHi?: string; link?: string }): Promise<ApiResult<{ recipients: number }>> {
    return apiRequest('POST', '/admin/announcements', input);
  },
};

export interface AttendanceItem {
  id: string; date: string; employee: string; mobile?: string;
  checkInAt: string; checkOutAt?: string | null; status: string;
}

export interface QuestionItem {
  id: string; section: string; textEn: string; textHi?: string; type: string;
  options: string[]; mandatory: boolean; order: number; isActive: boolean;
}

export interface ServiceItem {
  id: string; name: string; description?: string; category?: string; price?: number;
  arrivalOptions?: number[]; isActive: boolean;
}

export interface TrainingProgramItem {
  _id: string; id: string; title: string; description?: string; language: 'en' | 'hi';
  mode: 'online' | 'offline'; trainerName?: string; schedule?: string; durationMin?: number;
  meetingLink?: string; location?: string; mandatoryForActivation: boolean; issueCertificate: boolean;
  status: 'draft' | 'published' | 'archived'; assigned: number; completed: number; createdAt: string;
}

export interface LessonItem {
  id: string; title: string; type: string; order: number; content?: string; originalName?: string; uri?: string;
}

export interface WithdrawalItem {
  id: string; employee?: string; name?: string; amount: number; upiId?: string; status: string; note?: string; createdAt: string;
}

export interface TrainingProgressItem {
  id: string; employee: string; mobile?: string; email?: string; status: string;
  completedLessons: number; totalLessons: number; quizScore?: number; attendance?: string | null;
  certificateIssued: boolean; completedAt?: string;
}
