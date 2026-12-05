'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useAppointments,
  useCancelAppointment,
  useConfirmAppointment,
  useCompleteAppointment,
} from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDateTime, getAppointmentStatus, APPOINTMENT_TYPE_LABEL } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'SCHEDULED', label: 'Programada' },
  { value: 'CONFIRMED', label: 'Confirmada' },
  { value: 'COMPLETED', label: 'Completada' },
  { value: 'CANCELLED', label: 'Cancelada' },
  { value: 'NO_SHOW', label: 'No asistió' },
];

export default function AppointmentsPage() {
  const router = useRouter();
  const isAdvisor = useAuthStore((s) => s.isAdvisor());
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const { data, isLoading } = useAppointments({ page, limit: 10, status: status || undefined });
  const cancel = useCancelAppointment();
  const confirm = useConfirmAppointment();
  const complete = useCompleteAppointment();

  async function act(fn: () => Promise<unknown>, okMsg: string) {
    try {
      await fn();
      toast.success(okMsg);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Citas médicas</h2>
          <p className="text-sm text-gray-500">Gestiona tus citas y consultas</p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={() => router.push('/dashboard/appointments/new')}>
          Agendar cita
        </Button>
      </div>

      <div className="flex gap-3">
        <Select
          options={STATUS_OPTIONS}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por estado"
          className="w-48"
        />
      </div>

      {isLoading ? (
        <SkeletonTable rows={6} cols={5} />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Calendar size={24} />}
          title="Sin citas"
          description="Agenda tu primera cita médica"
          action={{ label: 'Agendar cita', onClick: () => router.push('/dashboard/appointments/new') }}
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha y hora</TableHead>
                <TableHead>Cita</TableHead>
                <TableHead>Modalidad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((appt) => {
                const s = getAppointmentStatus(appt.status);
                const open = appt.status === 'SCHEDULED' || appt.status === 'CONFIRMED';
                return (
                  <TableRow key={appt.id} zebra>
                    <TableCell className="whitespace-nowrap">{formatDateTime(appt.scheduledAt)}</TableCell>
                    <TableCell>
                      <span className="font-medium text-gray-900">{appt.title}</span>
                      {(appt.providerName || appt.location) && (
                        <span className="block text-xs text-gray-500">{[appt.providerName, appt.location].filter(Boolean).join(' · ')}</span>
                      )}
                    </TableCell>
                    <TableCell>{APPOINTMENT_TYPE_LABEL[appt.type] ?? appt.type}</TableCell>
                    <TableCell>
                      <Badge variant={s.variant as 'default'}>{s.label}</Badge>
                    </TableCell>
                    <TableCell>
                      {open && (
                        <div className="flex flex-wrap gap-1">
                          {isAdvisor && appt.status === 'SCHEDULED' && (
                            <Button size="sm" variant="outline" onClick={() => void act(() => confirm.mutateAsync({ id: appt.id }), 'Cita confirmada')}>
                              Confirmar
                            </Button>
                          )}
                          {isAdvisor && (
                            <Button size="sm" variant="outline" onClick={() => void act(() => complete.mutateAsync({ id: appt.id }), 'Cita completada')}>
                              Completar
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (window.confirm('¿Cancelar esta cita?')) void act(() => cancel.mutateAsync({ id: appt.id }), 'Cita cancelada');
                            }}
                          >
                            Cancelar
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <Pagination page={page} totalPages={data.meta.totalPages} total={data.meta.total} limit={10} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
