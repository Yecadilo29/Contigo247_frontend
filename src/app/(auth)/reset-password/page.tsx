'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { authApi, getApiError } from '@/lib/api';
import { passwordSchema } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const schema = z
  .object({ password: passwordSchema, passwordConfirm: z.string() })
  .refine((d) => d.password === d.passwordConfirm, { message: 'Las contraseñas no coinciden', path: ['passwordConfirm'] });

type FormData = z.infer<typeof schema>;

function ResetForm() {
  const params = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');

  // Keep the one-time token in memory and remove it from the address bar / history right away
  useEffect(() => {
    const t = params.get('token');
    if (t) {
      setToken(t);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [params]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    setServerError('');
    try {
      await authApi.post('/auth/reset-password', { token, ...data });
      setDone(true);
    } catch (err) {
      setServerError(getApiError(err).message);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle size={32} className="text-green-600" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">Contraseña actualizada</h1>
        <Link href="/login" className="text-sm font-medium text-blue-600 hover:underline">
          Iniciar sesión
        </Link>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <h1 className="text-xl font-bold text-gray-900">Enlace no válido</h1>
        <p className="text-sm text-gray-500">El enlace de recuperación no es válido o ya fue usado.</p>
        <Link href="/forgot-password" className="text-sm font-medium text-blue-600 hover:underline">
          Solicitar un enlace nuevo
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-gray-900">Nueva contraseña</h1>
        <p className="text-sm text-gray-500">Elige una contraseña segura que no uses en otros sitios.</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <Input
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          hint="Mínimo 10 caracteres, con mayúscula, minúscula, número y símbolo"
          error={errors.password?.message}
          required
          {...register('password')}
        />
        <Input
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.passwordConfirm?.message}
          required
          {...register('passwordConfirm')}
        />
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {serverError}
          </div>
        )}
        <Button type="submit" isLoading={isSubmitting} size="lg" className="mt-2 w-full">
          Guardar contraseña
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
