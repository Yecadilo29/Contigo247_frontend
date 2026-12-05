'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';
import { authApi, getApiError } from '@/lib/api';
import { Spinner } from '@/components/ui/spinner';

type State = { kind: 'working' } | { kind: 'ok' } | { kind: 'error'; message: string };

function VerifyEmail() {
  const params = useSearchParams();
  const [state, setState] = useState<State>({ kind: 'working' });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // the token is single use: never send it twice (strict mode runs effects twice)
    started.current = true;

    const token = params.get('token');
    window.history.replaceState(null, '', window.location.pathname);
    if (!token) {
      setState({ kind: 'error', message: 'El enlace de verificación no es válido.' });
      return;
    }
    authApi
      .post('/auth/verify-email', { token })
      .then(() => setState({ kind: 'ok' }))
      .catch((err: unknown) => setState({ kind: 'error', message: getApiError(err).message }));
  }, [params]);

  if (state.kind === 'working') return <Spinner centered size="lg" />;

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className={`flex h-16 w-16 items-center justify-center rounded-full ${state.kind === 'ok' ? 'bg-green-100' : 'bg-red-100'}`}>
        {state.kind === 'ok' ? <CheckCircle size={32} className="text-green-600" /> : <XCircle size={32} className="text-red-600" />}
      </div>
      <h1 className="text-xl font-bold text-gray-900">{state.kind === 'ok' ? 'Correo verificado' : 'No pudimos verificar tu correo'}</h1>
      <p className="max-w-sm text-sm text-gray-500">
        {state.kind === 'ok' ? 'Tu cuenta ya está activa. Ya puedes iniciar sesión.' : state.message}
      </p>
      <Link href="/login" className="text-sm font-medium text-blue-600 hover:underline">
        Ir al inicio de sesión
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
