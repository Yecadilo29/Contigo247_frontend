'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { FileText, Calendar, Bell, Users } from 'lucide-react';
import { useAuthStore } from '@/hooks/useAuth';
import { useRequests, useAppointments, useUnreadCount, useBeneficiaries } from '@/lib/queries';
import { StatCard } from '@/components/ui/stat-card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDateTime, getRequestStatus, getAppointmentStatus } from '@/lib/utils';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: requestsData, isLoading: loadingRequests } = useRequests({ limit: 5 });
  // The query key contains this date: it MUST stay the same between renders. A fresh `new Date()` on every
  // render produced a new key each time, so GET /appointments was fired again after every response, forever.
  const from = useMemo(() => {
    const d = new Date();
    d.setSeconds(0, 0);
    return d.toISOString();
  }, []);
  const { data: appointmentsData, isLoading: loadingAppointments } = useAppointments({
    limit: 5,
    from,
    order: 'asc',
  });
  const { data: beneficiariesData } = useBeneficiaries({ limit: 1 });
  const { data: unreadCount = 0 } = useUnreadCount();

  const openRequests = requestsData?.items.filter(
    (r) => !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(r.status),
  ).length ?? 0;

  const upcomingAppointments = appointmentsData?.items.filter(
    (a) => a.status === 'SCHEDULED' || a.status === 'CONFIRMED',
  ).length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Greeting */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          Hola, {user?.firstName} 👋
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Aquí tienes un resumen de tu actividad.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loadingRequests ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <StatCard
              title="Solicitudes abiertas"
              value={openRequests}
              icon={<FileText size={18} />}
              colorClass="bg-blue-50 text-blue-600"
              subtitle="Entre las más recientes"
            />
            <StatCard
              title="Citas próximas"
              value={upcomingAppointments}
              icon={<Calendar size={18} />}
              colorClass="bg-green-50 text-green-600"
              subtitle="Agendadas"
            />
            <StatCard
              title="Notificaciones"
              value={unreadCount}
              icon={<Bell size={18} />}
              colorClass="bg-amber-50 text-amber-600"
              subtitle="Sin leer"
            />
            <StatCard
              title="Beneficiarios"
              value={beneficiariesData?.meta.total ?? 0}
              icon={<Users size={18} />}
              colorClass="bg-purple-50 text-purple-600"
              subtitle="Registrados"
            />
          </>
        )}
      </div>

      {/* Recent requests + upcoming appointments */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent requests */}
        <Card>
          <CardHeader>
            <CardTitle>Solicitudes recientes</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingRequests ? (
              <div className="flex flex-col gap-0">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex gap-3 border-b border-gray-100 px-6 py-3 last:border-0">
                    <div className="h-4 w-4/5 animate-pulse rounded bg-gray-200" />
                    <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
                  </div>
                ))}
              </div>
            ) : requestsData?.items.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-gray-400">No hay solicitudes aún</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {requestsData?.items.map((req) => {
                  const status = getRequestStatus(req.status);
                  return (
                    <li key={req.id}>
                      <Link
                        href={`/dashboard/requests/${req.id}`}
                        className="flex items-center justify-between px-6 py-3 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0 mr-4">
                          <span className="text-sm font-medium text-gray-900 truncate">{req.title}</span>
                          <span className="text-xs text-gray-400">{formatDateTime(req.createdAt)}</span>
                        </div>
                        <Badge variant={status.variant as 'default'}>{status.label}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Upcoming appointments */}
        <Card>
          <CardHeader>
            <CardTitle>Próximas citas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingAppointments ? (
              <div className="flex flex-col gap-0">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex gap-3 border-b border-gray-100 px-6 py-3 last:border-0">
                    <div className="h-4 w-4/5 animate-pulse rounded bg-gray-200" />
                  </div>
                ))}
              </div>
            ) : appointmentsData?.items.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-gray-400">No hay citas próximas</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {appointmentsData?.items.map((appt) => {
                  const status = getAppointmentStatus(appt.status);
                  return (
                    <li key={appt.id} className="flex items-center justify-between px-6 py-3">
                      <div className="flex flex-col gap-0.5 min-w-0 mr-4">
                        <span className="text-sm font-medium text-gray-900 truncate">
                          {appt.title}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatDateTime(appt.scheduledAt)}
                        </span>
                      </div>
                      <Badge variant={status.variant as 'default'}>{status.label}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
