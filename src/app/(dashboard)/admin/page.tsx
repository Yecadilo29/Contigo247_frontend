'use client';

import Link from 'next/link';
import { Users, FileText, CheckCircle, Clock, Calendar, FolderOpen, LifeBuoy, Shield, List, UserCog, Building2 } from 'lucide-react';
import { useDashboardStats } from '@/lib/queries';
import { StatCard } from '@/components/ui/stat-card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const LINKS = [
  { href: '/admin/users', label: 'Usuarios y roles', icon: <UserCog size={16} /> },
  { href: '/admin/categories', label: 'Categorías', icon: <List size={16} /> },
  { href: '/admin/providers', label: 'Prestadores de salud (IPS)', icon: <Building2 size={16} /> },
  { href: '/admin/audit-logs', label: 'Registro de auditoría', icon: <Shield size={16} /> },
];

export default function AdminPage() {
  const { data: stats, isLoading } = useDashboardStats();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Panel de administración</h2>
        <p className="text-sm text-gray-500">Resumen general de la plataforma</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
        ) : stats ? (
          <>
            <StatCard title="Usuarios" value={stats.users.total} subtitle={`${stats.users.active} activos · ${stats.users.newThisMonth} nuevos este mes`} icon={<Users size={18} />} colorClass="bg-blue-50 text-blue-600" />
            <StatCard title="Solicitudes abiertas" value={stats.requests.open} subtitle={`${stats.requests.total} en total`} icon={<FileText size={18} />} colorClass="bg-amber-50 text-amber-600" />
            <StatCard title="Resueltas este mes" value={stats.requests.resolvedThisMonth} icon={<CheckCircle size={18} />} colorClass="bg-green-50 text-green-600" />
            <StatCard title="Tiempo promedio" value={stats.requests.avgResolutionDays != null ? `${stats.requests.avgResolutionDays.toFixed(1)} d` : '—'} subtitle="Días para resolver" icon={<Clock size={18} />} colorClass="bg-purple-50 text-purple-600" />
            <StatCard title="Citas programadas" value={stats.appointments.scheduled} subtitle={`${stats.appointments.completedThisMonth} completadas este mes`} icon={<Calendar size={18} />} colorClass="bg-green-50 text-green-600" />
            <StatCard title="Documentos" value={stats.documents.total} subtitle={`${stats.documents.uploadedThisMonth} subidos este mes`} icon={<FolderOpen size={18} />} colorClass="bg-blue-50 text-blue-600" />
            <StatCard title="Casos de soporte abiertos" value={stats.supportCases.open} subtitle={`${stats.supportCases.closedThisMonth} cerrados este mes`} icon={<LifeBuoy size={18} />} colorClass="bg-amber-50 text-amber-600" />
          </>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Acciones rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                {l.icon}
                {l.label}
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
