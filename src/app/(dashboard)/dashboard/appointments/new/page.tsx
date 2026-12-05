'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateAppointment, useBeneficiaries, useRequests, useProviders } from '@/lib/queries';
import { APPOINTMENT_DURATION_OPTIONS, SPECIALTY_OPTIONS } from '@/lib/catalogs';
import { getErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { APPOINTMENT_TYPE_LABEL } from '@/lib/utils';

const schema = z.object({
  title: z.string().trim().min(5, 'Mínimo 5 caracteres').max(200),
  type: z.enum(['IN_PERSON', 'PHONE', 'VIDEO', 'HOME_VISIT']),
  scheduledAt: z
    .string()
    .min(1, 'Elige fecha y hora')
    .refine((v) => new Date(v).getTime() > Date.now(), 'La cita debe ser en el futuro'),
  durationMinutes: z.coerce.number().int().min(15, 'Mínimo 15 minutos').max(240, 'Máximo 240 minutos'),
  location: z.string().trim().max(300).optional(),
  meetingUrl: z.union([z.string().url('URL no válida'), z.literal('')]).optional(),
  description: z.string().trim().max(1000).optional(),
  specialty: z.string().optional(),
  providerId: z.string().optional(),
  beneficiaryId: z.string().optional(),
  requestId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const TYPE_OPTIONS = Object.entries(APPOINTMENT_TYPE_LABEL).map(([value, label]) => ({ value, label }));

export default function NewAppointmentPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const create = useCreateAppointment();
  const { data: beneficiaries } = useBeneficiaries({ limit: 50 });
  const { data: requests } = useRequests({ limit: 50 });
  const { data: providers } = useProviders();

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { type: 'IN_PERSON', durationMinutes: 30 } });

  const providerOptions = (providers ?? []).map((p) => ({ value: p.id, label: p.city ? `${p.name} — ${p.city}` : p.name }));

  // Picking a specialty / provider fills the title and place for the user, but never overwrites what they typed
  const titleIsAuto = () => /^Cita de /.test(getValues('title') ?? '') || !getValues('title');
  function onSpecialty(value: string) {
    if (value && titleIsAuto()) setValue('title', `Cita de ${value}`, { shouldValidate: true });
  }
  function onProvider(id: string) {
    const provider = providers?.find((p) => p.id === id);
    if (provider && !getValues('location')) {
      setValue('location', provider.city ? `${provider.name}, ${provider.city}` : provider.name);
    }
  }

  async function onSubmit(data: FormData) {
    setServerError('');
    try {
      await create.mutateAsync({
        title: data.title,
        type: data.type,
        // <input type="datetime-local"> is local time: convert to an unambiguous ISO instant
        scheduledAt: new Date(data.scheduledAt).toISOString(),
        durationMinutes: data.durationMinutes,
        location: data.location || undefined,
        meetingUrl: data.meetingUrl || undefined,
        description: data.description || undefined,
        providerId: data.providerId || undefined,
        beneficiaryId: data.beneficiaryId || undefined,
        requestId: data.requestId || undefined,
      });
      router.push('/dashboard/appointments');
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Agendar cita</h2>
        <p className="mt-1 text-sm text-gray-500">Registra una cita médica para recibir recordatorios</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos de la cita</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Especialidad"
                placeholder="Selecciona (opcional)"
                options={SPECIALTY_OPTIONS}
                hint="Rellena el título automáticamente"
                {...register('specialty', { onChange: (e: React.ChangeEvent<HTMLSelectElement>) => onSpecialty(e.target.value) })}
              />
              <Select
                label="Prestador (IPS)"
                placeholder="Selecciona (opcional)"
                options={providerOptions}
                hint={providers && providers.length === 0 ? 'Aún no hay prestadores registrados' : 'Clínica, hospital o laboratorio'}
                {...register('providerId', { onChange: (e: React.ChangeEvent<HTMLSelectElement>) => onProvider(e.target.value) })}
              />
            </div>

            <Input label="Título" placeholder="Ej: Control con cardiología" error={errors.title?.message} required {...register('title')} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Fecha y hora" type="datetime-local" error={errors.scheduledAt?.message} required {...register('scheduledAt')} />
              <Select label="Duración" options={APPOINTMENT_DURATION_OPTIONS} error={errors.durationMinutes?.message} {...register('durationMinutes')} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select label="Modalidad" options={TYPE_OPTIONS} error={errors.type?.message} required {...register('type')} />
              <Input label="Lugar" placeholder="Clínica, dirección…" error={errors.location?.message} {...register('location')} />
            </div>

            <Input label="Enlace de videollamada" type="url" placeholder="https://…" error={errors.meetingUrl?.message} {...register('meetingUrl')} />
            <Textarea label="Notas" rows={3} error={errors.description?.message} {...register('description')} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Para"
                placeholder="Yo mismo (titular)"
                options={beneficiaries?.items.map((b) => ({ value: b.id, label: `${b.firstName} ${b.lastName}` })) ?? []}
                {...register('beneficiaryId')}
              />
              <Select
                label="Solicitud relacionada"
                placeholder="Ninguna"
                options={requests?.items.map((r) => ({ value: r.id, label: r.title })) ?? []}
                {...register('requestId')}
              />
            </div>

            {serverError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {serverError}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancelar
              </Button>
              <Button type="submit" isLoading={isSubmitting}>
                Agendar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
