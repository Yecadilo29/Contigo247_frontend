'use client';

import { useState } from 'react';
import { UserCog } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUsers, useUpdateUserStatus, useAssignRole, useRemoveRole } from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { useDebounced } from '@/hooks/useDebounced';
import { useAuthStore } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDate } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'INACTIVE', label: 'Inactivo' },
  { value: 'SUSPENDED', label: 'Suspendido' },
  { value: 'PENDING_VERIFICATION', label: 'Pendiente de verificación' },
];
const ROLE_LABEL: Record<string, string> = {
  USER: 'Usuario',
  ADVISOR: 'Asesor',
  ADMIN: 'Administrador',
  SUPER_ADMIN: 'Super administrador',
};
const ROLE_OPTIONS = Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }));
const STATUS_VARIANT: Record<string, 'success' | 'muted' | 'error' | 'warning'> = {
  ACTIVE: 'success',
  INACTIVE: 'muted',
  SUSPENDED: 'error',
  PENDING_VERIFICATION: 'warning',
};

export default function UsersAdminPage() {
  const me = useAuthStore((s) => s.user);
  const isSuper = useAuthStore((s) => s.isSuperAdmin());
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const debounced = useDebounced(search, 350);

  const { data, isLoading } = useUsers({ page, limit: 15, search: debounced || undefined, status: status || undefined, role: role || undefined });
  const updateStatus = useUpdateUserStatus();
  const assignRole = useAssignRole();
  const removeRole = useRemoveRole();

  async function run(fn: () => Promise<unknown>, okMsg: string) {
    try {
      await fn();
      toast.success(okMsg);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  // Granting / removing admin roles is reserved to SUPER_ADMIN (the server enforces it too)
  const assignable = ROLE_OPTIONS.filter((r) => isSuper || r.value === 'USER' || r.value === 'ADVISOR');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Usuarios y roles</h2>
        <p className="text-sm text-gray-500">Cada cambio queda registrado en la auditoría</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input placeholder="Buscar por nombre o correo" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Buscar usuarios" />
        <Select options={STATUS_OPTIONS} placeholder="Todos los estados" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Estado" />
        <Select options={ROLE_OPTIONS} placeholder="Todos los roles" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Rol" />
      </div>

      {isLoading ? (
        <SkeletonTable rows={8} cols={5} />
      ) : !data?.items.length ? (
        <EmptyState icon={<UserCog size={24} />} title="Sin usuarios" description="No hay usuarios con los filtros actuales" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Alta</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((u) => {
                const self = u.id === me?.id;
                const protectedUser = u.roles.includes('SUPER_ADMIN') || (u.roles.includes('ADMIN') && !isSuper);
                return (
                  <TableRow key={u.id} zebra>
                    <TableCell>
                      <span className="font-medium text-gray-900">{u.firstName} {u.lastName}</span>
                      <span className="block text-xs text-gray-500">{u.email}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <Badge key={r} variant="info">
                            {ROLE_LABEL[r] ?? r}
                            {!self && !protectedUser && u.roles.length > 1 && (isSuper || r === 'USER' || r === 'ADVISOR') && (
                              <button
                                className="ml-1 text-blue-400 hover:text-red-600"
                                aria-label={`Quitar rol ${r}`}
                                onClick={() => void run(() => removeRole.mutateAsync({ id: u.id, role: r }), 'Rol quitado')}
                              >
                                ×
                              </button>
                            )}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant={STATUS_VARIANT[u.status] ?? 'default'}>{STATUS_OPTIONS.find((s) => s.value === u.status)?.label ?? u.status}</Badge></TableCell>
                    <TableCell className="whitespace-nowrap text-gray-500">{formatDate(u.createdAt)}</TableCell>
                    <TableCell>
                      {self || protectedUser ? (
                        <span className="text-xs text-gray-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          <Select
                            aria-label="Agregar rol"
                            placeholder="+ rol"
                            options={assignable.filter((r) => !u.roles.includes(r.value))}
                            value=""
                            onChange={(e) => e.target.value && void run(() => assignRole.mutateAsync({ id: u.id, role: e.target.value }), 'Rol asignado')}
                            className="h-8 w-24 text-xs"
                          />
                          {u.status === 'ACTIVE' ? (
                            <Button size="sm" variant="outline" onClick={() => window.confirm(`¿Suspender a ${u.firstName}?`) && void run(() => updateStatus.mutateAsync({ id: u.id, status: 'SUSPENDED' }), 'Usuario suspendido')}>
                              Suspender
                            </Button>
                          ) : u.status !== 'PENDING_VERIFICATION' ? (
                            <Button size="sm" variant="outline" onClick={() => void run(() => updateStatus.mutateAsync({ id: u.id, status: 'ACTIVE' }), 'Usuario activado')}>
                              Activar
                            </Button>
                          ) : null}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pagination page={page} totalPages={data.meta.totalPages} total={data.meta.total} limit={15} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
