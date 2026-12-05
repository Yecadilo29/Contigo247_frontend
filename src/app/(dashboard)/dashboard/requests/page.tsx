'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { useRequests } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDate, getRequestStatus, getPriority } from '@/lib/utils';
import { useDebounced } from '@/hooks/useDebounced';

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'DRAFT', label: 'Borrador' },
  { value: 'SUBMITTED', label: 'Enviada' },
  { value: 'IN_REVIEW', label: 'En revisión' },
  { value: 'IN_PROGRESS', label: 'En progreso' },
  { value: 'WAITING_USER', label: 'Esperando usuario' },
  { value: 'WAITING_PROVIDER', label: 'Esperando proveedor' },
  { value: 'RESOLVED', label: 'Resuelta' },
  { value: 'CLOSED', label: 'Cerrada' },
  { value: 'CANCELLED', label: 'Cancelada' },
];

export default function RequestsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const debouncedSearch = useDebounced(search, 350);
  const { data, isLoading } = useRequests({ page, limit: 10, search: debouncedSearch || undefined, status: status || undefined });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Solicitudes</h2>
          <p className="text-sm text-gray-500">Gestiona todas tus solicitudes de salud</p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={() => router.push('/dashboard/requests/new')}>
          Nueva solicitud
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            placeholder="Buscar solicitudes…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            aria-label="Buscar solicitudes"
          />
        </div>
        <Select
          options={STATUS_OPTIONS}
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          aria-label="Filtrar por estado"
          className="sm:w-48"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={8} cols={5} />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Search size={24} />}
          title="Sin solicitudes"
          description={search || status ? 'Intenta ajustar los filtros' : 'Crea tu primera solicitud para comenzar'}
          action={!search && !status ? { label: 'Nueva solicitud', onClick: () => router.push('/dashboard/requests/new') } : undefined}
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Prioridad</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((req) => {
                const status = getRequestStatus(req.status);
                const priority = getPriority(req.priority);
                return (
                  <TableRow
                    key={req.id}
                    onClick={() => router.push(`/dashboard/requests/${req.id}`)}
                    zebra
                  >
                    <TableCell>
                      <span className="font-medium text-gray-900">{req.title}</span>
                    </TableCell>
                    <TableCell className="text-gray-500">{req.categoryName}</TableCell>
                    <TableCell>
                      <Badge variant={status.variant as 'default'}>{status.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={priority.variant as 'default'}>{priority.label}</Badge>
                    </TableCell>
                    <TableCell className="text-gray-500 whitespace-nowrap">{formatDate(req.createdAt)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <Pagination
            page={page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            limit={10}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
