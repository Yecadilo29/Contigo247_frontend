'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { authApi, getErrorMessage } from '@/lib/api';
import { setAccessToken } from '@/lib/token';
import { useAuthStore } from '@/hooks/useAuth';
import { emailSchema, passwordSchema, phoneSchema } from '@/lib/validation';
import type { AuthUser } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const schema = z
  .object({
    firstName: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
    lastName: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
    email: emailSchema,
    phone: z.union([phoneSchema, z.literal('')]).optional(),
    password: passwordSchema,
    passwordConfirm: z.string(),
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar los términos y condiciones' }) }),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    message: 'Las contraseñas no coinciden',
    path: ['passwordConfirm'],
  });

type FormData = z.infer<typeof schema>;

type RegisterResponse =
  | { requiresVerification: true; message: string }
  | { requiresVerification: false; user: AuthUser; accessToken: string };

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    setServerError('');
    try {
      const res = await authApi.post<{ data: RegisterResponse }>('/auth/register', {
        ...data,
        phone: data.phone || undefined,
      });
      const result = res.data.data;
      if (result.requiresVerification) {
        setPendingEmail(data.email);
        return;
      }
      setAccessToken(result.accessToken);
      setUser(result.user);
      router.replace('/dashboard');
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  }

  if (pendingEmail) {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
          <MailCheck size={32} className="text-blue-600" />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold text-gray-900">Confirma tu correo</h1>
          <p className="max-w-sm text-sm text-gray-500">
            Si <strong>{pendingEmail}</strong> es válido, te enviamos un enlace de confirmación. Ábrelo para activar tu cuenta.
          </p>
        </div>
        <Link href="/login" className="text-sm font-medium text-blue-600 hover:underline">
          Ir al inicio de sesión
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-gray-900">Crea tu cuenta</h1>
        <p className="text-sm text-gray-500">Empieza a gestionar tu salud hoy</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Nombre" autoComplete="given-name" error={errors.firstName?.message} required {...register('firstName')} />
          <Input label="Apellido" autoComplete="family-name" error={errors.lastName?.message} required {...register('lastName')} />
        </div>

        <Input
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          placeholder="ana@correo.com"
          error={errors.email?.message}
          required
          {...register('email')}
        />

        <Input
          label="Teléfono"
          type="tel"
          autoComplete="tel"
          placeholder="+573001234567"
          hint="Opcional — para notificaciones por SMS"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <div className="relative">
          <Input
            label="Contraseña"
            type={showPw ? 'text' : 'password'}
            autoComplete="new-password"
            hint="Mínimo 10 caracteres, con mayúscula, minúscula, número y símbolo"
            error={errors.password?.message}
            required
            className="pr-10"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-3 top-[34px] text-gray-400 transition-colors hover:text-gray-600"
            aria-label={showPw ? 'Ocultar' : 'Mostrar'}
          >
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <Input
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.passwordConfirm?.message}
          required
          {...register('passwordConfirm')}
        />

        <label className="flex items-start gap-2 text-sm text-gray-600">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-gray-300" {...register('acceptTerms')} />
          <span>Acepto los términos y condiciones y el tratamiento de mis datos personales (Ley 1581 de 2012).</span>
        </label>
        {errors.acceptTerms && <p className="-mt-2 text-xs text-red-600">{errors.acceptTerms.message}</p>}

        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <Button type="submit" isLoading={isSubmitting} size="lg" className="mt-2 w-full">
          Crear cuenta
        </Button>
      </form>

      <p className="text-center text-sm text-gray-500">
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="font-medium text-blue-600 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
