'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { useCreateRequest, useSubmitRequest, useRequestCategories, useBeneficiaries } from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const schema = z.object({
  title:          z.string().trim().min(5, 'Mínimo 5 caracteres').max(200, 'Máximo 200 caracteres'),
  description:    z.string().trim().min(20, 'Describe con más detalle (mín. 20 caracteres)').max(5000),
  categoryId:     z.string().min(1, 'Selecciona una categoría'),
  priority:       z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  beneficiaryId:  z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const PRIORITY_OPTIONS = [
  { value: 'LOW',    label: 'Baja' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'HIGH',   label: 'Alta' },
  { value: 'URGENT', label: 'Urgente' },
];

export default function NewRequestPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const createRequest = useCreateRequest();
  const submitRequest = useSubmitRequest();
  const { data: categories } = useRequestCategories();
  const { data: beneficiariesData } = useBeneficiaries({ limit: 50 });

  const categoryOptions = categories?.map((c) => ({ value: c.id, label: c.name })) ?? [];

  const beneficiaryOptions = beneficiariesData?.items.map((b) => ({
    value: b.id,
    label: `${b.firstName} ${b.lastName}`,
  })) ?? [];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'MEDIUM' },
  });

  async function onSubmit(data: FormData, submit?: boolean) {
    setServerError('');
    try {
      // The API always creates a draft; sending it is its own step (and its own audit entry)
      const created = await createRequest.mutateAsync({
        ...data,
        beneficiaryId: data.beneficiaryId || undefined,
      });
      if (submit) await submitRequest.mutateAsync(created.id);
      router.push(`/dashboard/requests/${created.id}`);
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Nueva solicitud</h2>
        <p className="text-sm text-gray-500 mt-1">Completa la información de tu solicitud de salud</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Información de la solicitud</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" noValidate>
            <Input
              label="Título"
              placeholder="Ej: Autorización para cirugía de rodilla"
              error={errors.title?.message}
              required
              {...register('title')}
            />

            <Textarea
              label="Descripción"
              placeholder="Describe con detalle qué necesitas, incluyendo diagnóstico, médico tratante y urgencia…"
              error={errors.description?.message}
              required
              rows={5}
              {...register('description')}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Categoría"
                options={categoryOptions}
                placeholder="Selecciona una categoría"
                error={errors.categoryId?.message}
                required
                {...register('categoryId')}
              />

              <Select
                label="Prioridad"
                options={PRIORITY_OPTIONS}
                error={errors.priority?.message}
                required
                {...register('priority')}
              />
            </div>

            {beneficiaryOptions.length > 0 && (
              <Select
                label="Beneficiario"
                options={beneficiaryOptions}
                placeholder="Yo mismo (titular)"
                hint="Si la solicitud es para un familiar"
                {...register('beneficiaryId')}
              />
            )}

            {serverError && (
              <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {serverError}
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="secondary"
                isLoading={isSubmitting}
                onClick={handleSubmit((data) => onSubmit(data, false))}
              >
                Guardar borrador
              </Button>
              <Button
                type="button"
                isLoading={isSubmitting}
                onClick={handleSubmit((data) => onSubmit(data, true))}
              >
                Enviar solicitud
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
