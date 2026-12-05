import type { RequestStatus } from '@/types/api';

// Mirrors the state machine in backend/src/modules/requests/requests.service.ts so the UI only offers valid actions.
// The server stays the authority: it re-checks every transition.

type Actor = 'OWNER' | 'STAFF' | 'ADMIN';

const FLOW: Partial<Record<RequestStatus, Partial<Record<RequestStatus, Actor[]>>>> = {
  DRAFT: { SUBMITTED: ['OWNER'], CANCELLED: ['OWNER', 'ADMIN'] },
  SUBMITTED: { IN_REVIEW: ['STAFF'], CANCELLED: ['OWNER', 'STAFF'] },
  IN_REVIEW: { IN_PROGRESS: ['STAFF'], CANCELLED: ['STAFF'] },
  IN_PROGRESS: { WAITING_USER: ['STAFF'], WAITING_PROVIDER: ['STAFF'], RESOLVED: ['STAFF'], CANCELLED: ['STAFF'] },
  WAITING_USER: { IN_PROGRESS: ['OWNER', 'STAFF'], CANCELLED: ['OWNER', 'STAFF'] },
  WAITING_PROVIDER: { IN_PROGRESS: ['STAFF'], CANCELLED: ['STAFF'] },
  RESOLVED: { CLOSED: ['OWNER', 'STAFF'], IN_PROGRESS: ['STAFF'] },
};

export const TRANSITION_LABEL: Partial<Record<RequestStatus, string>> = {
  SUBMITTED: 'Enviar solicitud',
  IN_REVIEW: 'Pasar a revisión',
  IN_PROGRESS: 'Poner en gestión',
  WAITING_USER: 'Esperar respuesta del usuario',
  WAITING_PROVIDER: 'Esperar al prestador',
  RESOLVED: 'Marcar como resuelta',
  CLOSED: 'Cerrar solicitud',
  CANCELLED: 'Cancelar solicitud',
};

export function availableTransitions(status: RequestStatus, isOwner: boolean, roles: string[]): RequestStatus[] {
  const admin = roles.includes('ADMIN') || roles.includes('SUPER_ADMIN');
  const staff = admin || roles.includes('ADVISOR');
  const targets = FLOW[status] ?? {};
  return (Object.keys(targets) as RequestStatus[]).filter((to) =>
    (targets[to] ?? []).some((a) => (a === 'OWNER' && isOwner) || (a === 'STAFF' && staff) || (a === 'ADMIN' && admin)),
  );
}
