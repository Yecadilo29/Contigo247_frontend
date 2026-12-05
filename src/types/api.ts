// Mirrors the backend DTOs (backend/src/modules/*/*.dto.ts). Dates travel as ISO strings.

// ── Generic wrappers ──────────────────────────────────────────────────────────

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
}

/** What list hooks return: the items plus the pagination block. */
export interface Page<T> {
  items: T[];
  meta: PaginationMeta;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  status: string;
  roles: string[];
  emailVerifiedAt: string | null;
  createdAt: string;
}

export interface LoginResult {
  user: AuthUser;
  accessToken: string;
  expiresIn: number;
}

// ── Users ─────────────────────────────────────────────────────────────────────

export interface UserResponse extends AuthUser {
  lastLoginAt: string | null;
  updatedAt: string;
}

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type RoleName = 'USER' | 'ADVISOR' | 'ADMIN' | 'SUPER_ADMIN';

// ── Beneficiaries ─────────────────────────────────────────────────────────────

export type DocumentIdType = 'CC' | 'CE' | 'TI' | 'PA' | 'RC' | 'PEP' | 'PPT' | 'NIT';
export type Relationship = 'SELF' | 'SPOUSE' | 'CHILD' | 'PARENT' | 'SIBLING' | 'GRANDPARENT' | 'OTHER';
export type HealthRegime = 'CONTRIBUTIVO' | 'SUBSIDIADO' | 'ESPECIAL' | 'EXCEPCION';

export interface BeneficiaryResponse {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  documentType: DocumentIdType;
  documentNumber: string;
  birthDate: string;
  relationship: Relationship;
  healthRegime: HealthRegime;
  epsName: string;
  epsCode: string | null;
  affiliationNum: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Requests ──────────────────────────────────────────────────────────────────

export type RequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IN_REVIEW'
  | 'IN_PROGRESS'
  | 'WAITING_USER'
  | 'WAITING_PROVIDER'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELLED';

export type RequestPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface RequestCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface RequestComment {
  id: string;
  requestId: string;
  authorId: string;
  authorName: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RequestTimeline {
  id: string;
  requestId: string;
  actorId: string | null;
  actorName: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  note: string | null;
  createdAt: string;
}

export interface RequestResponse {
  id: string;
  userId: string;
  requesterName: string | null;
  beneficiaryId: string | null;
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  status: RequestStatus;
  priority: RequestPriority;
  assignedToId: string | null;
  assignedToName: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  commentsCount: number;
  documentsCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Row of the advisor queue (GET /advisor/requests). */
export interface QueueRequest {
  id: string;
  title: string;
  status: RequestStatus;
  priority: RequestPriority;
  assignedToId: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; firstName: string; lastName: string };
  category: { id: string; name: string };
  assignedTo: { id: string; firstName: string; lastName: string } | null;
  _count: { comments: number; documents: number };
}

// ── Appointments ──────────────────────────────────────────────────────────────

export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type AppointmentType = 'IN_PERSON' | 'PHONE' | 'VIDEO' | 'HOME_VISIT';

export interface AppointmentResponse {
  id: string;
  requestId: string | null;
  userId: string;
  beneficiaryId: string | null;
  providerId: string | null;
  type: AppointmentType;
  status: AppointmentStatus;
  title: string;
  description: string | null;
  scheduledAt: string;
  durationMinutes: number;
  providerName: string | null;
  location: string | null;
  meetingUrl: string | null;
  notes: string | null;
  cancelReason: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Documents ─────────────────────────────────────────────────────────────────

export type DocumentStatus = 'PENDING' | 'UPLOADED' | 'FAILED' | 'DELETED';

export type DocumentType =
  | 'CEDULA'
  | 'EPS_CARD'
  | 'MEDICAL_ORDER'
  | 'AUTHORIZATION'
  | 'LAB_RESULT'
  | 'PRESCRIPTION'
  | 'DISCHARGE_SUMMARY'
  | 'CONSENT_FORM'
  | 'INVOICE'
  | 'REPORT'
  | 'OTHER';

export interface DocumentResponse {
  id: string;
  userId: string;
  requestId: string | null;
  beneficiaryId: string | null;
  type: DocumentType;
  name: string;
  description: string | null;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  uploadedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InitiateUploadResult {
  document: DocumentResponse;
  uploadUrl: string;
  uploadHeaders: Record<string, string>;
  expiresIn: number;
}

// ── Notifications ─────────────────────────────────────────────────────────────

export type NotificationChannel = 'EMAIL' | 'SMS' | 'PUSH' | 'IN_APP';

export interface NotificationResponse {
  id: string;
  userId: string;
  channel: NotificationChannel;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  readAt: string | null;
  refType: string | null;
  refId: string | null;
  createdAt: string;
}

// ── Admin ─────────────────────────────────────────────────────────────────────

export interface DashboardStats {
  users: { total: number; active: number; newThisMonth: number };
  requests: { total: number; open: number; resolvedThisMonth: number; avgResolutionDays: number | null };
  appointments: { total: number; scheduled: number; completedThisMonth: number };
  documents: { total: number; uploadedThisMonth: number };
  supportCases: { total: number; open: number; closedThisMonth: number };
}

export interface AuditLogEntry {
  id: string;
  userId: string | null;
  action: string;
  entity: string | null;
  entityId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  detail: unknown;
  createdAt: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
}

// ── Support Cases ─────────────────────────────────────────────────────────────

export type SupportCaseStatus = 'OPEN' | 'IN_PROGRESS' | 'PENDING_USER' | 'RESOLVED' | 'CLOSED';
export type SupportCaseType =
  | 'GENERAL_INQUIRY'
  | 'COMPLAINT'
  | 'FOLLOW_UP'
  | 'EMERGENCY'
  | 'AUTHORIZATION'
  | 'REFERRAL';

export interface SupportCaseResponse {
  id: string;
  userId: string;
  advisorId: string | null;
  requestId: string | null;
  type: SupportCaseType;
  status: SupportCaseStatus;
  priority: RequestPriority;
  subject: string;
  description: string;
  resolution: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Health providers (IPS) ────────────────────────────────────────────────────

export interface HealthProvider {
  id: string;
  name: string;
  type: string;
  specialty: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
}
