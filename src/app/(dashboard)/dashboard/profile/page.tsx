'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/hooks/useAuth';
import { useUpdateProfile, useChangePassword } from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { passwordSchema, phoneSchema } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const profileSchema = z.object({
  firstName: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
  lastName: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
  phone: z.union([phoneSchema, z.literal('')]).optional(),
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordFormSchema = z
  .object({ currentPassword: z.string().min(1, 'Requerida'), newPassword: passwordSchema, newPasswordConfirm: z.string() })
  .refine((d) => d.newPassword === d.newPasswordConfirm, { message: 'Las contraseñas no coinciden', path: ['newPasswordConfirm'] })
  .refine((d) => d.currentPassword !== d.newPassword, { message: 'Debe ser distinta a la actual', path: ['newPassword'] });
type PasswordForm = z.infer<typeof passwordFormSchema>;

export default function ProfilePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();

  const profile = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', phone: user?.phone ?? '' },
  });
  const pw = useForm<PasswordForm>({ resolver: zodResolver(passwordFormSchema) });

  async function saveProfile(v: ProfileForm) {
    try {
      await updateProfile.mutateAsync({ firstName: v.firstName, lastName: v.lastName, phone: v.phone || null });
      toast.success('Perfil actualizado');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function savePassword(v: PasswordForm) {
    try {
      await changePassword.mutateAsync(v);
      toast.success('Contraseña cambiada. Inicia sesión de nuevo.');
      await logout(); // the server revoked every session
      router.replace('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Mi perfil</h2>
        <p className="text-sm text-gray-500">{user?.email}</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Datos personales</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={profile.handleSubmit(saveProfile)} className="flex flex-col gap-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Nombre" error={profile.formState.errors.firstName?.message} required {...profile.register('firstName')} />
              <Input label="Apellido" error={profile.formState.errors.lastName?.message} required {...profile.register('lastName')} />
            </div>
            <Input label="Teléfono" type="tel" error={profile.formState.errors.phone?.message} {...profile.register('phone')} />
            <Button type="submit" className="self-end" isLoading={profile.formState.isSubmitting}>Guardar cambios</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Cambiar contraseña</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={pw.handleSubmit(savePassword)} className="flex flex-col gap-4" noValidate>
            <Input label="Contraseña actual" type="password" autoComplete="current-password" error={pw.formState.errors.currentPassword?.message} required {...pw.register('currentPassword')} />
            <Input label="Nueva contraseña" type="password" autoComplete="new-password" hint="Mínimo 10 caracteres, con mayúscula, minúscula, número y símbolo" error={pw.formState.errors.newPassword?.message} required {...pw.register('newPassword')} />
            <Input label="Confirmar nueva contraseña" type="password" autoComplete="new-password" error={pw.formState.errors.newPasswordConfirm?.message} required {...pw.register('newPasswordConfirm')} />
            <Button type="submit" className="self-end" isLoading={pw.formState.isSubmitting}>Cambiar contraseña</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
