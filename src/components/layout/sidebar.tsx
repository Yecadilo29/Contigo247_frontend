'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, FileText, Calendar, Bell, Users, FolderOpen,
  Shield, LogOut, ChevronRight, HeartHandshake, X, UserCog, Building2, Tag,
} from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/hooks/useAuth';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  { href: '/dashboard',               label: 'Inicio',         icon: <LayoutDashboard size={18} /> },
  { href: '/dashboard/requests',      label: 'Solicitudes',    icon: <FileText size={18} /> },
  { href: '/dashboard/appointments',  label: 'Citas',          icon: <Calendar size={18} /> },
  { href: '/dashboard/documents',     label: 'Documentos',     icon: <FolderOpen size={18} /> },
  { href: '/dashboard/beneficiaries', label: 'Beneficiarios',  icon: <Users size={18} /> },
  { href: '/dashboard/notifications', label: 'Notificaciones', icon: <Bell size={18} /> },
  { href: '/advisor',                 label: 'Cola de casos',  icon: <HeartHandshake size={18} />, roles: ['ADVISOR', 'ADMIN', 'SUPER_ADMIN'] },
  { href: '/admin',                   label: 'Administración', icon: <Shield size={18} />,         roles: ['ADMIN', 'SUPER_ADMIN'] },
  { href: '/admin/users',             label: 'Usuarios',       icon: <UserCog size={18} />,        roles: ['ADMIN', 'SUPER_ADMIN'] },
  { href: '/admin/categories',        label: 'Categorías',     icon: <Tag size={18} />,            roles: ['ADMIN', 'SUPER_ADMIN'] },
  { href: '/admin/providers',         label: 'Prestadores',    icon: <Building2 size={18} />,      roles: ['ADMIN', 'SUPER_ADMIN'] },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const visibleItems = navItems.filter(
    (item) => !item.roles || item.roles.some((r) => user?.roles.includes(r)),
  );

  // Longest matching href wins, so /admin/users doesn't also light up /admin
  const activeHref = visibleItems
    .filter((i) => (i.href === '/dashboard' ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <>
      {/* Backdrop (mobile) */}
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} aria-hidden />}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-gray-100 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <HeartHandshake size={16} className="text-white" />
            </div>
            <span className="text-base font-bold text-gray-900">CONTIGO 24/7</span>
          </div>
          <button onClick={onClose} className="lg:hidden text-gray-400 hover:text-gray-600" aria-label="Cerrar menú">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Principal">
          <ul className="flex flex-col gap-0.5">
            {visibleItems.map((item) => {
              const isActive = item.href === activeHref;
              return (
                <li key={item.href}>
                  {/* next/link: client-side navigation + automatic prefetch (no full page reloads) */}
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                    )}
                  >
                    <span className={cn(isActive ? 'text-blue-600' : 'text-gray-400')}>{item.icon}</span>
                    {item.label}
                    {isActive && <ChevronRight size={14} className="ml-auto text-blue-400" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {user && (
          <div className="border-t border-gray-100 p-4">
            <div className="flex items-center gap-3 rounded-lg px-2 py-2">
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                {getInitials(user.firstName, user.lastName)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">
                  {user.firstName} {user.lastName}
                </p>
                <p className="truncate text-xs text-gray-500">{user.roles[0]}</p>
              </div>
              <button
                onClick={() => void handleLogout()}
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
