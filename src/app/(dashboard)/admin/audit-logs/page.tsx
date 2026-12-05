'use client';

import { useState } from 'react';
import { Shield } from 'lucide-react';
import { useAuditLogs } from '@/lib/queries';
import { useDebounced } from '@/hooks/useDebounced';
import { Input, Select } from '@/components/ui/input';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

const ACTIONS = [
  'CREATE', 'READ', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'PASSWORD_CHANGE', 'PASSWORD_RESET',
  'EMAIL_VERIFY', 'ROLE_CHANGE', 'STATUS_CHANGE', 'DOCUMENT_UPLOAD', 'DOCUMENT_DOWNLOAD', 'DOCUMENT_DELETE',
  'EXPORT', 'SUBMIT', 'CANCEL', 'TRANSITION', 'CLOSE', 'ADMIN_ACCESS',
].map((a) => ({ value: a, label: a }));

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const debouncedEntity = useDebounced(entity, 350);

  const { data, isLoading } = useAuditLogs({ page, limit: 20, action: action || undefined, entity: debouncedEntity || undefined });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Registro de auditoría</h2>
        <p className="text-sm text-gray-500">Quién hizo qué y cuándo (los datos personales no se guardan aquí)</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          options={ACTIONS}
          placeholder="Todas las acciones"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por acción"
        />
        <Input
          placeholder="Recurso (p. ej. Request)"
          value={entity}
          onChange={(e) => {
            setEntity(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por recurso"
        />
      </div>

      {isLoading ? (
        <SkeletonTable rows={10} cols={5} />
      ) : !data?.items.length ? (
        <EmptyState icon={<Shield size={24} />} title="Sin registros" description="No se encontraron registros con los filtros actuales" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Recurso</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((log) => (
                <TableRow key={log.id} zebra>
                  <TableCell className="whitespace-nowrap text-xs">{formatDateTime(log.createdAt)}</TableCell>
                  <TableCell className="font-mono text-xs">{log.userId ? `${log.userId.slice(0, 8)}…` : '—'}</TableCell>
                  <TableCell>
                    <Badge variant={log.action === 'LOGIN_FAILED' ? 'error' : 'info'}>{log.action}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {log.entity ?? '—'}
                    {log.entityId && <span className="text-gray-400"> :{log.entityId.slice(0, 8)}</span>}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-gray-400">{log.ipAddress ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} totalPages={data.meta.totalPages} total={data.meta.total} limit={20} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
