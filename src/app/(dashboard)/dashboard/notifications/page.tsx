'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications, useMarkRead, useMarkAllRead } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { cn, formatRelative } from '@/lib/utils';
import type { NotificationResponse } from '@/types/api';

/** Where a notification leads, when it points at something we have a page for. */
function targetOf(n: NotificationResponse): string | null {
  if (n.refType === 'Request' && n.refId) return `/dashboard/requests/${n.refId}`;
  if (n.refType === 'Appointment') return '/dashboard/appointments';
  return null;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useNotifications({ page, limit: 20 });
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();

  const hasUnread = data?.items.some((n) => !n.isRead) ?? false;

  function open(n: NotificationResponse) {
    if (!n.isRead) markRead.mutate([n.id]);
    const target = targetOf(n);
    if (target) router.push(target);
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Notificaciones</h2>
          <p className="text-sm text-gray-500">Mantente al día con tu actividad</p>
        </div>
        {hasUnread && (
          <Button variant="outline" size="sm" leftIcon={<CheckCheck size={14} />} onClick={() => markAllRead.mutate()} isLoading={markAllRead.isPending}>
            Marcar todas como leídas
          </Button>
        )}
      </div>

      {isLoading ? (
        <Spinner centered />
      ) : !data?.items.length ? (
        <EmptyState icon={<Bell size={24} />} title="Sin notificaciones" description="Cuando haya actividad en tu cuenta, aparecerá aquí" />
      ) : (
        <div className="flex flex-col gap-1">
          {data.items.map((n) => (
            <button
              key={n.id}
              onClick={() => open(n)}
              className={cn(
                'flex w-full items-start gap-4 rounded-xl border px-4 py-3.5 text-left transition-colors',
                n.isRead ? 'border-gray-200 bg-white hover:bg-gray-50' : 'border-blue-100 bg-blue-50 hover:bg-blue-100',
              )}
            >
              <div className={cn('mt-1.5 h-2 w-2 flex-shrink-0 rounded-full', n.isRead ? 'bg-transparent' : 'bg-blue-500')} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm', n.isRead ? 'font-normal text-gray-700' : 'font-medium text-gray-900')}>{n.title}</p>
                <p className="text-sm text-gray-600">{n.body}</p>
                <p className="mt-0.5 text-xs text-gray-400">{formatRelative(n.createdAt)}</p>
              </div>
            </button>
          ))}

          <Pagination className="mt-3" page={page} totalPages={data.meta.totalPages} total={data.meta.total} limit={20} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
