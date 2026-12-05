'use client';

import { useState } from 'react';
import Link from 'next/link';
import { HeartHandshake, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdvisorRequests, useSelfAssign, useAssignRequest, useUsers, useAdvisorCases, useCloseCase } from '@/lib/queries';
import { useAuthStore } from '@/hooks/useAuth';
import { getErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { cn, formatDate, getRequestStatus, getPriority } from '@/lib/utils';

export default function AdvisorPage() {
  const [queuePage, setQueuePage] = useState(1);
  const [casesPage, setCasesPage] = useState(1);
  const [mine, setMine] = useState(false);
  const [closing, setClosing] = useState<string | null>(null);
  const [resolution, setResolution] = useState('');

  const { data: queueData, isLoading: loadingQueue } = useAdvisorRequests({ page: queuePage, limit: 10, assignedToMe: mine });
  const { data: casesData, isLoading: loadingCases } = useAdvisorCases({ page: casesPage, limit: 10 });

  const selfAssign = useSelfAssign();
  const assign = useAssignRequest();
  const closeCase = useCloseCase();

  // Only administrators can hand a request to a specific advisor (the server enforces it too)
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const { data: advisorsData } = useUsers({ role: 'ADVISOR', status: 'ACTIVE', limit: 100 });
  const advisorOptions = (advisorsData?.items ?? []).map((a) => ({ value: a.id, label: `${a.firstName} ${a.lastName}` }));

  async function assignTo(requestId: string, advisorId: string) {
    if (!advisorId) return;
    try {
      await assign.mutateAsync({ requestId, advisorId });
      toast.success('Solicitud asignada');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function take(id: string) {
    try {
      await selfAssign.mutateAsync(id);
      toast.success('Solicitud asignada a ti');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function submitClose() {
    if (!closing) return;
    try {
      await closeCase.mutateAsync({ id: closing, resolution });
      toast.success('Caso cerrado');
      setClosing(null);
      setResolution('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Panel del asesor</h2>
        <p className="text-sm text-gray-500">Toma solicitudes sin asignar y gestiona tus casos</p>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-semibold text-gray-800">
            <HeartHandshake size={18} className="text-blue-500" />
            Bandeja de solicitudes
            {queueData?.meta.total !== undefined && <Badge variant="info">{queueData.meta.total}</Badge>}
          </h3>
          <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-sm" role="tablist">
            {[
              { v: false, label: 'Disponibles' },
              { v: true, label: 'Mis solicitudes' },
            ].map((t) => (
              <button
                key={String(t.v)}
                role="tab"
                aria-selected={mine === t.v}
                onClick={() => {
                  setMine(t.v);
                  setQueuePage(1);
                }}
                className={cn('rounded-md px-3 py-1.5 font-medium transition-colors', mine === t.v ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50')}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loadingQueue ? (
          <SkeletonTable rows={5} cols={6} />
        ) : !queueData?.items.length ? (
          <EmptyState icon={<HeartHandshake size={24} />} title="Bandeja vacía" description={mine ? 'No tienes solicitudes asignadas' : 'No hay solicitudes pendientes'} />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Solicitud</TableHead>
                  <TableHead>Solicitante</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queueData.items.map((req) => {
                  const s = getRequestStatus(req.status);
                  const p = getPriority(req.priority);
                  return (
                    <TableRow key={req.id} zebra>
                      <TableCell>
                        <Link href={`/dashboard/requests/${req.id}`} className="font-medium text-blue-600 hover:underline">
                          {req.title}
                        </Link>
                        <span className="block text-xs text-gray-400">{req.category.name}</span>
                      </TableCell>
                      <TableCell>{req.user.firstName} {req.user.lastName}</TableCell>
                      <TableCell><Badge variant={p.variant as 'default'}>{p.label}</Badge></TableCell>
                      <TableCell><Badge variant={s.variant as 'default'}>{s.label}</Badge></TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(req.createdAt)}</TableCell>
                      <TableCell>
                        {isAdmin && advisorOptions.length > 0 ? (
                          <Select
                            aria-label={`Asignar «${req.title}» a un asesor`}
                            placeholder="Asignar a…"
                            options={advisorOptions}
                            value={req.assignedTo?.id ?? ''}
                            disabled={assign.isPending}
                            onChange={(e) => void assignTo(req.id, e.target.value)}
                            className="h-8 w-40 text-xs"
                          />
                        ) : req.assignedTo ? (
                          <span className="text-xs text-gray-500">{req.assignedTo.firstName} {req.assignedTo.lastName}</span>
                        ) : (
                          <Button size="sm" variant="outline" leftIcon={<UserCheck size={14} />} disabled={selfAssign.isPending} onClick={() => void take(req.id)}>
                            Tomar
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <Pagination page={queuePage} totalPages={queueData.meta.totalPages} total={queueData.meta.total} limit={10} onPageChange={setQueuePage} />
          </>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h3 className="text-base font-semibold text-gray-800">Mis casos de soporte</h3>

        {loadingCases ? (
          <SkeletonTable rows={4} cols={5} />
        ) : !casesData?.items.length ? (
          <Card>
            <CardContent className="py-8">
              <p className="text-center text-sm text-gray-400">No tienes casos de soporte</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asunto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Apertura</TableHead>
                  <TableHead>Solicitud</TableHead>
                  <TableHead>Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {casesData.items.map((c) => (
                  <TableRow key={c.id} zebra>
                    <TableCell className="font-medium text-gray-900">{c.subject}</TableCell>
                    <TableCell>
                      <Badge variant={c.status === 'CLOSED' ? 'success' : 'info'}>{c.status === 'CLOSED' ? 'Cerrado' : 'Abierto'}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(c.createdAt)}</TableCell>
                    <TableCell>
                      {c.requestId ? (
                        <Link href={`/dashboard/requests/${c.requestId}`} className="text-sm text-blue-600 hover:underline">
                          Ver solicitud
                        </Link>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      {c.status !== 'CLOSED' && (
                        <Button size="sm" variant="outline" onClick={() => setClosing(c.id)}>
                          Cerrar
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination page={casesPage} totalPages={casesData.meta.totalPages} total={casesData.meta.total} limit={10} onPageChange={setCasesPage} />
          </>
        )}
      </section>

      <Modal
        open={closing !== null}
        onClose={() => setClosing(null)}
        title="Cerrar caso"
        description="Describe cómo se resolvió; el usuario recibirá una notificación."
        footer={
          <>
            <Button variant="outline" onClick={() => setClosing(null)}>Cancelar</Button>
            <Button disabled={resolution.trim().length < 10} isLoading={closeCase.isPending} onClick={() => void submitClose()}>
              Cerrar caso
            </Button>
          </>
        }
      >
        <Textarea label="Resolución" rows={4} value={resolution} onChange={(e) => setResolution(e.target.value)} maxLength={2000} hint="Mínimo 10 caracteres" />
      </Modal>
    </div>
  );
}
