'use client';

import { useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useBeneficiaries, useCreateBeneficiary, useDeleteBeneficiary } from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { phoneSchema } from '@/lib/validation';
import {
  DOCUMENT_ID_OPTIONS,
  EPS_OPTIONS,
  EPS_OTHER,
  REGIME_LABEL,
  REGIME_OPTIONS,
  RELATIONSHIP_LABEL,
  RELATIONSHIP_OPTIONS,
} from '@/lib/catalogs';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDate } from '@/lib/utils';

const schema = z.object({
  firstName: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
  lastName: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
  documentType: z.enum(['CC', 'CE', 'TI', 'PA', 'RC', 'PEP', 'PPT', 'NIT']),
  documentNumber: z.string().trim().min(4, 'Mínimo 4 caracteres').max(20).regex(/^[A-Za-z0-9-]+$/, 'Solo letras, números y guion'),
  birthDate: z.string().min(1, 'Requerida').refine((v) => new Date(v).getTime() <= Date.now(), 'No puede ser futura'),
  relationship: z.enum(['SELF', 'SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'GRANDPARENT', 'OTHER']),
  healthRegime: z.enum(['CONTRIBUTIVO', 'SUBSIDIADO', 'ESPECIAL', 'EXCEPCION']),
  epsChoice: z.string().min(1, 'Selecciona tu EPS'),
  epsName: z.string().trim().max(150).optional(),
  affiliationNum: z.string().trim().max(30).optional(),
  phone: z.union([phoneSchema, z.literal('')]).optional(),
  notes: z.string().trim().max(1000).optional(),
}).refine((d) => d.epsChoice !== EPS_OTHER || (d.epsName ?? '').trim().length >= 2, {
  message: 'Escribe el nombre de la EPS',
  path: ['epsName'],
});
type FormData = z.infer<typeof schema>;

export default function BeneficiariesPage() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useBeneficiaries({ page, limit: 12 });
  const create = useCreateBeneficiary();
  const remove = useDeleteBeneficiary();

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { documentType: 'CC', relationship: 'CHILD', healthRegime: 'CONTRIBUTIVO', epsChoice: '' },
  });
  const epsChoice = useWatch({ control, name: 'epsChoice' });

  async function onSubmit(values: FormData) {
    try {
      const { epsChoice: choice, epsName, ...rest } = values;
      await create.mutateAsync({
        ...rest,
        epsName: choice === EPS_OTHER ? (epsName ?? '').trim() : choice,
        affiliationNum: values.affiliationNum || undefined,
        phone: values.phone || undefined,
        notes: values.notes || undefined,
      });
      toast.success('Beneficiario agregado');
      reset();
      setOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este beneficiario?')) return;
    try {
      await remove.mutateAsync(id);
      toast.success('Beneficiario eliminado');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Beneficiarios</h2>
          <p className="text-sm text-gray-500">Familiares y personas a tu cargo para quienes gestionas trámites</p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={() => setOpen(true)}>
          Agregar beneficiario
        </Button>
      </div>

      {isLoading ? (
        <Spinner centered />
      ) : !data?.items.length ? (
        <EmptyState icon={<Users size={24} />} title="Sin beneficiarios" description="Agrega a quienes acompañas para gestionar sus trámites" action={{ label: 'Agregar beneficiario', onClick: () => setOpen(true) }} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.items.map((b) => (
              <Card key={b.id}>
                <CardContent className="flex flex-col gap-2 pt-6">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">{b.firstName} {b.lastName}</p>
                      <p className="text-xs text-gray-500">{b.documentType} {b.documentNumber}</p>
                    </div>
                    <Button size="sm" variant="ghost" aria-label={`Eliminar a ${b.firstName}`} onClick={() => void handleDelete(b.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="info">{RELATIONSHIP_LABEL[b.relationship] ?? b.relationship}</Badge>
                    <Badge variant="muted">{REGIME_LABEL[b.healthRegime] ?? b.healthRegime}</Badge>
                  </div>
                  <p className="text-sm text-gray-600">{b.epsName}</p>
                  <p className="text-xs text-gray-400">Nacimiento: {formatDate(b.birthDate)}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <Pagination page={page} totalPages={data.meta.totalPages} total={data.meta.total} limit={12} onPageChange={setPage} />
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Agregar beneficiario" size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Nombre" error={errors.firstName?.message} required {...register('firstName')} />
            <Input label="Apellido" error={errors.lastName?.message} required {...register('lastName')} />
            <Select label="Tipo de documento" options={DOCUMENT_ID_OPTIONS} error={errors.documentType?.message} required {...register('documentType')} />
            <Input label="Número de documento" error={errors.documentNumber?.message} required {...register('documentNumber')} />
            <Input label="Fecha de nacimiento" type="date" error={errors.birthDate?.message} required {...register('birthDate')} />
            <Select label="Parentesco" options={RELATIONSHIP_OPTIONS} error={errors.relationship?.message} required {...register('relationship')} />
            <Select label="Régimen de salud" options={REGIME_OPTIONS} error={errors.healthRegime?.message} required {...register('healthRegime')} />
            <Select
              label="EPS"
              options={EPS_OPTIONS}
              placeholder="Selecciona tu EPS"
              error={errors.epsChoice?.message}
              required
              {...register('epsChoice')}
            />
            {epsChoice === EPS_OTHER && (
              <Input label="Nombre de la EPS" error={errors.epsName?.message} required {...register('epsName')} />
            )}
            <Input label="N.º de afiliación" error={errors.affiliationNum?.message} {...register('affiliationNum')} />
            <Input label="Teléfono" type="tel" error={errors.phone?.message} {...register('phone')} />
          </div>
          <Textarea label="Notas" rows={2} error={errors.notes?.message} {...register('notes')} />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" isLoading={isSubmitting}>Guardar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
