import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

// ─── Tailwind class merging ───────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Date helpers ─────────────────────────────────────

export function formatDate(date: string | Date, fmt = 'dd/MM/yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, fmt, { locale: es });
}

export function formatDateTime(date: string | Date): string {
  return formatDate(date, 'dd/MM/yyyy HH:mm');
}

export function formatRelative(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(d, { addSuffix: true, locale: es });
}

// ─── Status helpers ───────────────────────────────────

type StatusVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'muted';

const REQUEST_STATUS_MAP: Record<string, { label: string; variant: StatusVariant }> = {
  DRAFT:            { label: 'Borrador',          variant: 'muted' },
  SUBMITTED:        { label: 'Enviada',            variant: 'info' },
  IN_REVIEW:        { label: 'En revisión',        variant: 'warning' },
  IN_PROGRESS:      { label: 'En proceso',         variant: 'warning' },
  WAITING_USER:     { label: 'Esperando usuario',  variant: 'warning' },
  WAITING_PROVIDER: { label: 'Esperando proveedor',variant: 'warning' },
  RESOLVED:         { label: 'Resuelta',           variant: 'success' },
  CLOSED:           { label: 'Cerrada',            variant: 'muted' },
  CANCELLED:        { label: 'Cancelada',          variant: 'error' },
};

const APPOINTMENT_STATUS_MAP: Record<string, { label: string; variant: StatusVariant }> = {
  SCHEDULED:  { label: 'Programada',  variant: 'info' },
  CONFIRMED:  { label: 'Confirmada',  variant: 'success' },
  CANCELLED:  { label: 'Cancelada',   variant: 'error' },
  COMPLETED:  { label: 'Completada',  variant: 'muted' },
  NO_SHOW:    { label: 'No asistió',  variant: 'error' },
};

const PRIORITY_MAP: Record<string, { label: string; variant: StatusVariant }> = {
  LOW:    { label: 'Baja',     variant: 'muted' },
  MEDIUM: { label: 'Media',    variant: 'info' },
  HIGH:   { label: 'Alta',     variant: 'warning' },
  URGENT: { label: 'Urgente',  variant: 'error' },
};

export const APPOINTMENT_TYPE_LABEL: Record<string, string> = {
  IN_PERSON: 'Presencial',
  PHONE: 'Telefónica',
  VIDEO: 'Videollamada',
  HOME_VISIT: 'Domiciliaria',
};

export const DOCUMENT_TYPE_LABEL: Record<string, string> = {
  CEDULA: 'Documento de identidad',
  EPS_CARD: 'Carné de EPS',
  MEDICAL_ORDER: 'Orden médica',
  AUTHORIZATION: 'Autorización',
  LAB_RESULT: 'Resultado de laboratorio',
  PRESCRIPTION: 'Fórmula médica',
  DISCHARGE_SUMMARY: 'Epicrisis',
  CONSENT_FORM: 'Consentimiento',
  INVOICE: 'Factura',
  REPORT: 'Informe',
  OTHER: 'Otro',
};

export function getRequestStatus(status: string) {
  return REQUEST_STATUS_MAP[status] ?? { label: status, variant: 'default' as StatusVariant };
}

export function getAppointmentStatus(status: string) {
  return APPOINTMENT_STATUS_MAP[status] ?? { label: status, variant: 'default' as StatusVariant };
}

export function getPriority(priority: string) {
  return PRIORITY_MAP[priority] ?? { label: priority, variant: 'default' as StatusVariant };
}

// ─── File size helper ─────────────────────────────────

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Truncate text ────────────────────────────────────

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '…';
}

// ─── Initials ─────────────────────────────────────────

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}
