import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api } from './api';
import { useAuthStore } from '@/hooks/useAuth';
import type {
  ApiResponse,
  AuthUser,
  Page,
  BeneficiaryResponse,
  RequestResponse,
  RequestCategory,
  RequestComment,
  RequestTimeline,
  QueueRequest,
  AppointmentResponse,
  DocumentResponse,
  InitiateUploadResult,
  NotificationResponse,
  DashboardStats,
  AuditLogEntry,
  AdminCategory,
  SupportCaseResponse,
  UserResponse,
  PaginationMeta,
  HealthProvider,
} from '@/types/api';

// ── Query keys ────────────────────────────────────────────────────────────────

export const QK = {
  me: ['me'] as const,
  beneficiaries: (p?: object) => ['beneficiaries', p ?? {}] as const,
  requests: (p?: object) => ['requests', 'list', p ?? {}] as const,
  request: (id: string) => ['requests', 'detail', id] as const,
  requestComments: (id: string) => ['requests', 'detail', id, 'comments'] as const,
  requestTimeline: (id: string) => ['requests', 'detail', id, 'timeline'] as const,
  requestCategories: ['requests', 'categories'] as const,
  appointments: (p?: object) => ['appointments', p ?? {}] as const,
  documents: (p?: object) => ['documents', p ?? {}] as const,
  notifications: (p?: object) => ['notifications', 'list', p ?? {}] as const,
  unreadCount: ['notifications', 'unread'] as const,
  stats: ['admin', 'stats'] as const,
  auditLogs: (p?: object) => ['admin', 'audit-logs', p ?? {}] as const,
  adminCategories: ['admin', 'categories'] as const,
  users: (p?: object) => ['admin', 'users', p ?? {}] as const,
  advisorRequests: (p?: object) => ['advisor', 'requests', p ?? {}] as const,
  advisorCases: (p?: object) => ['advisor', 'cases', p ?? {}] as const,
  providers: (p?: object) => ['providers', p ?? {}] as const,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

type Params = Record<string, string | number | boolean | undefined>;

/** Drops empty filters so they never reach the URL (the backend validates every param). */
function clean(params?: Params): Params | undefined {
  if (!params) return undefined;
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));
}

async function getPage<T>(url: string, params?: Params): Promise<Page<T>> {
  const res = await api.get<ApiResponse<T[]>>(url, { params: clean(params) });
  const meta: PaginationMeta = res.data.meta ?? {
    page: 1,
    limit: res.data.data.length,
    total: res.data.data.length,
    totalPages: 1,
  };
  return { items: res.data.data, meta };
}

async function getOne<T>(url: string): Promise<T> {
  const res = await api.get<ApiResponse<T>>(url);
  return res.data.data;
}

/** Queries only run once the session is restored (otherwise the first calls would race the refresh). */
function useEnabled(extra = true): boolean {
  return useAuthStore((s) => s.status === 'authenticated') && extra;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: async (data: { firstName?: string; lastName?: string; phone?: string | null }) => {
      const res = await api.patch<ApiResponse<AuthUser>>('/users/me', data);
      return res.data.data;
    },
    onSuccess: (user) => setUser(user),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string; newPasswordConfirm: string }) =>
      api.post('/auth/change-password', data),
  });
}

// ── Beneficiaries ─────────────────────────────────────────────────────────────

export function useBeneficiaries(params?: { page?: number; limit?: number; search?: string }) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.beneficiaries(params),
    queryFn: () => getPage<BeneficiaryResponse>('/beneficiaries', params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateBeneficiary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: object) => (await api.post<ApiResponse<BeneficiaryResponse>>('/beneficiaries', data)).data.data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['beneficiaries'] }),
  });
}

export function useUpdateBeneficiary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: object }) =>
      (await api.patch<ApiResponse<BeneficiaryResponse>>(`/beneficiaries/${id}`, data)).data.data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['beneficiaries'] }),
  });
}

export function useDeleteBeneficiary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/beneficiaries/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['beneficiaries'] }),
  });
}

// ── Requests ──────────────────────────────────────────────────────────────────

export interface RequestParams {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  categoryId?: string;
  search?: string;
}

export function useRequests(params?: RequestParams) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.requests(params),
    queryFn: () => getPage<RequestResponse>('/requests', params as Params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useRequest(id: string) {
  const enabled = useEnabled(!!id);
  return useQuery({ queryKey: QK.request(id), queryFn: () => getOne<RequestResponse>(`/requests/${id}`), enabled });
}

export function useRequestComments(id: string) {
  const enabled = useEnabled(!!id);
  return useQuery({
    queryKey: QK.requestComments(id),
    queryFn: () => getOne<RequestComment[]>(`/requests/${id}/comments`),
    enabled,
  });
}

export function useRequestTimeline(id: string) {
  const enabled = useEnabled(!!id);
  return useQuery({
    queryKey: QK.requestTimeline(id),
    queryFn: () => getOne<RequestTimeline[]>(`/requests/${id}/timeline`),
    enabled,
  });
}

/** Active categories: rarely change, so they stay cached for a long time. */
export function useRequestCategories() {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.requestCategories,
    queryFn: () => getOne<RequestCategory[]>('/requests/categories'),
    enabled,
    staleTime: 30 * 60_000,
  });
}

export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: object) => (await api.post<ApiResponse<RequestResponse>>('/requests', data)).data.data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['requests'] }),
  });
}

function useInvalidateRequest() {
  const qc = useQueryClient();
  return (id: string) => {
    void qc.invalidateQueries({ queryKey: ['requests'] });
    void qc.invalidateQueries({ queryKey: ['advisor'] });
    void qc.invalidateQueries({ queryKey: QK.request(id) });
  };
}

export function useSubmitRequest() {
  const invalidate = useInvalidateRequest();
  return useMutation({
    mutationFn: async (id: string) => (await api.post<ApiResponse<RequestResponse>>(`/requests/${id}/submit`)).data.data,
    onSuccess: (r) => invalidate(r.id),
  });
}

export function useTransitionRequest() {
  const invalidate = useInvalidateRequest();
  return useMutation({
    mutationFn: async ({ id, toStatus, note }: { id: string; toStatus: string; note?: string }) =>
      (await api.post<ApiResponse<RequestResponse>>(`/requests/${id}/transition/${toStatus}`, { note })).data.data,
    onSuccess: (r) => invalidate(r.id),
  });
}

export function useCancelRequest() {
  const invalidate = useInvalidateRequest();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) =>
      (await api.post<ApiResponse<RequestResponse>>(`/requests/${id}/cancel`, { reason })).data.data,
    onSuccess: (r) => invalidate(r.id),
  });
}

export function useAddComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ requestId, content, isInternal }: { requestId: string; content: string; isInternal?: boolean }) =>
      (await api.post<ApiResponse<RequestComment>>(`/requests/${requestId}/comments`, { content, isInternal: !!isInternal })).data
        .data,
    onSuccess: (_c, { requestId }) => {
      void qc.invalidateQueries({ queryKey: QK.requestComments(requestId) });
      void qc.invalidateQueries({ queryKey: ['requests', 'list'] });
    },
  });
}

// ── Appointments ──────────────────────────────────────────────────────────────

export interface AppointmentParams {
  page?: number;
  limit?: number;
  status?: string;
  from?: string;
  to?: string;
  order?: 'asc' | 'desc';
}

export function useAppointments(params?: AppointmentParams) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.appointments(params),
    queryFn: () => getPage<AppointmentResponse>('/appointments', params as Params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: object) => (await api.post<ApiResponse<AppointmentResponse>>('/appointments', data)).data.data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['appointments'] }),
  });
}

function useAppointmentAction(action: 'cancel' | 'confirm' | 'complete') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, cancelReason }: { id: string; cancelReason?: string }) =>
      (await api.post<ApiResponse<AppointmentResponse>>(`/appointments/${id}/${action}`, action === 'cancel' ? { cancelReason } : {})).data
        .data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['appointments'] }),
  });
}
export const useCancelAppointment = () => useAppointmentAction('cancel');
export const useConfirmAppointment = () => useAppointmentAction('confirm');
export const useCompleteAppointment = () => useAppointmentAction('complete');

// ── Documents ─────────────────────────────────────────────────────────────────

export interface DocumentParams {
  page?: number;
  limit?: number;
  type?: string;
  requestId?: string;
  beneficiaryId?: string;
}

export function useDocuments(params?: DocumentParams) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.documents(params),
    queryFn: () => getPage<DocumentResponse>('/documents', { ...params, status: 'UPLOADED' }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export interface UploadInput {
  file: File;
  type: string;
  name: string;
  description?: string;
  requestId?: string;
  beneficiaryId?: string;
}

/**
 * Upload flow: ask the API for a signed URL → PUT the file straight to object storage → confirm.
 * The API re-checks size and file signature on confirm, so a tampered client can't slip anything through.
 */
export function useUploadDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, ...meta }: UploadInput) => {
      const init = await api.post<ApiResponse<InitiateUploadResult>>('/documents/initiate', {
        ...meta,
        mimeType: file.type,
        sizeBytes: file.size,
      });
      const { document, uploadUrl, uploadHeaders } = init.data.data;

      const put = await fetch(uploadUrl, { method: 'PUT', headers: uploadHeaders, body: file });
      if (!put.ok) throw new Error('No se pudo subir el archivo al almacenamiento');

      const confirmed = await api.post<ApiResponse<DocumentResponse>>(`/documents/${document.id}/confirm`);
      return confirmed.data.data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['documents'] }),
  });
}

export function useDownloadDocument() {
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.get<ApiResponse<{ url: string }>>(`/documents/${id}/download`);
      return res.data.data.url;
    },
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['documents'] }),
  });
}

// ── Notifications ─────────────────────────────────────────────────────────────

export function useNotifications(params?: { page?: number; limit?: number; isRead?: boolean }) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.notifications(params),
    queryFn: () => getPage<NotificationResponse>('/notifications', params as Params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Header badge. Polls slowly and only while the tab is visible. */
export function useUnreadCount() {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.unreadCount,
    queryFn: async () => (await getOne<{ unreadCount: number }>('/notifications/unread-count')).unreadCount,
    enabled,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    staleTime: 30_000,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => api.patch('/notifications/mark-read', { ids }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.patch('/notifications/mark-all-read'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

// ── Admin ─────────────────────────────────────────────────────────────────────

export function useDashboardStats() {
  const enabled = useEnabled();
  return useQuery({ queryKey: QK.stats, queryFn: () => getOne<DashboardStats>('/admin/stats'), enabled, staleTime: 60_000 });
}

export function useAuditLogs(params?: { page?: number; limit?: number; action?: string; entity?: string }) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.auditLogs(params),
    queryFn: () => getPage<AuditLogEntry>('/admin/audit-logs', params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAdminCategories() {
  const enabled = useEnabled();
  return useQuery({ queryKey: QK.adminCategories, queryFn: () => getOne<AdminCategory[]>('/admin/categories'), enabled });
}

function useCategoryMutation<TVars>(fn: (v: TVars) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QK.adminCategories });
      void qc.invalidateQueries({ queryKey: QK.requestCategories });
    },
  });
}
export const useCreateCategory = () =>
  useCategoryMutation((data: { name: string; description?: string; isActive?: boolean }) => api.post('/admin/categories', data));
export const useUpdateCategory = () =>
  useCategoryMutation(({ id, data }: { id: string; data: object }) => api.patch(`/admin/categories/${id}`, data));
export const useDeleteCategory = () => useCategoryMutation((id: string) => api.delete(`/admin/categories/${id}`));

export function useUsers(params?: { page?: number; limit?: number; search?: string; status?: string; role?: string }) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.users(params),
    queryFn: () => getPage<UserResponse>('/users', params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useUpdateUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: string; reason?: string }) =>
      api.patch(`/users/${id}/status`, { status, reason }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useAssignRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => api.post(`/users/${id}/roles`, { role }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useRemoveRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => api.delete(`/users/${id}/roles/${role}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

// ── Advisor ───────────────────────────────────────────────────────────────────

export interface AdvisorRequestParams {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  search?: string;
  assignedToMe?: boolean;
}

export function useAdvisorRequests(params?: AdvisorRequestParams) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.advisorRequests(params),
    queryFn: () => getPage<QueueRequest>('/advisor/requests', { ...params, assignedToMe: params?.assignedToMe ? 'true' : undefined } as Params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useSelfAssign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => api.post(`/advisor/requests/${requestId}/self-assign`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['advisor'] });
      void qc.invalidateQueries({ queryKey: ['requests'] });
    },
  });
}

export function useAssignRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, advisorId }: { requestId: string; advisorId: string }) =>
      api.post(`/advisor/requests/${requestId}/assign`, { advisorId }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['advisor'] }),
  });
}

export function useAdvisorCases(params?: { page?: number; limit?: number; status?: string }) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.advisorCases(params),
    queryFn: () => getPage<SupportCaseResponse>('/advisor/cases', params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCloseCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: string }) => api.post(`/advisor/cases/${id}/close`, { resolution }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['advisor', 'cases'] }),
  });
}

// ── Health providers (IPS) ────────────────────────────────────────────────────

/** Active providers for the "Prestador" combo. Admins can ask for the deactivated ones too. */
export function useProviders(params?: { search?: string; city?: string; type?: string; includeInactive?: boolean }) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: QK.providers(params),
    queryFn: async () => {
      const res = await api.get<ApiResponse<HealthProvider[]>>('/providers', {
        params: clean({ ...params, includeInactive: params?.includeInactive ? 'true' : undefined, limit: 200 }),
      });
      return res.data.data;
    },
    enabled,
    staleTime: 10 * 60_000,
  });
}

type ProviderInput = Partial<Omit<HealthProvider, 'id'>> & { name?: string; type?: string };

export function useCreateProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: ProviderInput) => (await api.post<ApiResponse<HealthProvider>>('/providers', data)).data.data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['providers'] }),
  });
}

export function useUpdateProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProviderInput }) =>
      (await api.patch<ApiResponse<HealthProvider>>(`/providers/${id}`, data)).data.data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['providers'] }),
  });
}

export function useDeleteProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/providers/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['providers'] }),
  });
}
