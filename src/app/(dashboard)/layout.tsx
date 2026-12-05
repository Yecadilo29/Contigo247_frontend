'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { useAuthStore } from '@/hooks/useAuth';
import { Spinner } from '@/components/ui/spinner';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuthStore((s) => s.status);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const retryBootstrap = useAuthStore((s) => s.retryBootstrap);
  const [menuOpen, setMenuOpen] = useState(false);

  // Restore the session once (refresh cookie → access token → profile)
  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (status === 'anonymous') router.replace(`/login?from=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  // Backend not answering (still starting, or down): keep trying every few seconds instead of showing the login
  useEffect(() => {
    if (status !== 'unreachable') return;
    const timer = setTimeout(() => void retryBootstrap(), 3_000);
    return () => clearTimeout(timer);
  }, [status, retryBootstrap]);

  // Close the mobile menu after navigating
  useEffect(() => setMenuOpen(false), [pathname]);

  if (status === 'unreachable') {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <Spinner size="lg" />
        <h1 className="text-lg font-semibold text-gray-900">No se pudo conectar con el servidor</h1>
        <p className="max-w-md text-sm text-gray-600">
          Verifica que el backend esté encendido (<code>cd backend &amp;&amp; pnpm run dev</code>). Seguimos intentando
          automáticamente.
        </p>
        <button
          type="button"
          onClick={() => void retryBootstrap()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Reintentar ahora
        </button>
      </div>
    );
  }

  if (status !== 'authenticated') {
    return <Spinner centered size="lg" />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onMenu={() => setMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
