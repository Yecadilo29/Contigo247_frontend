'use client';

import { useState } from 'react';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useCreateProvider, useDeleteProvider, useProviders, useUpdateProvider } from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { useDebounced } from '@/hooks/useDebounced';
import { CITIES, PROVIDER_TYPE_OPTIONS, SPECIALTIES } from '@/lib/catalogs';
import { phoneSchema } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import type { HealthProvider } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(200),
  type: z.string().min(1, 'Selecciona el tipo'),
  specialty: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  address: z.string().trim().max(300).optional(),
  phone: z.union([phoneSchema, z.literal('')]).optional(),
  email: z.union([z.string().trim().email('Correo no válido'), z.literal('')]).optional(),
  isActive: z.boolean(),
});
type FormData = z.infer<typeof schema>;

const EMPTY: FormData = { name: '', type: '', specialty: '', city: '', address: '', phone: '', email: '', isActive: true };
const orNull = (v?: string) => (v && v.trim() ? v.trim() : null);

export default function ProvidersAdminPage() {
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search, 350);
  const { data: providers, isLoading } = useProviders({ includeInactive: true, search: debounced || undefined });
  const create = useCreateProvider();
  const update = useUpdateProvider();
  const remove = useDeleteProvider();

  const [modal, setModal] = useState<{ open: boolean; editing?: HealthProvider }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState<HealthProvider | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  function openCreate() {
    reset(EMPTY);
    setModal({ open: true });
  }

  function openEdit(p: HealthProvider) {
    reset({
      name: p.name,
      type: p.type,
      specialty: p.specialty ?? '',
      city: p.city ?? '',
      address: p.address ?? '',
      phone: p.phone ?? '',
      email: p.email ?? '',
      isActive: p.isActive,
    });
    setModal({ open: true, editing: p });
  }

  async function onSubmit(d: FormData) {
    const payload = {
      name: d.name,
      type: d.type,
      specialty: orNull(d.specialty),
      city: orNull(d.city),
      address: orNull(d.address),
      phone: orNull(d.phone),
      email: orNull(d.email),
      isActive: d.isActive,
    };
    try {
      if (modal.editing) await update.mutateAsync({ id: modal.editing.id, data: payload });
      else await create.mutateAsync(payload);
      toast.success('Prestador guardado');
      setModal({ open: false });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDelete(p: HealthProvider) {
    try {
      await remove.mutateAsync(p.id);
      toast.success('Prestador eliminado');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmDelete(null);
    }
  }

  async function toggleActive(p: HealthProvider) {
    try {
      await update.mutateAsync({ id: p.id, data: { isActive: !p.isActive } });
      toast.success(p.isActive ? 'Prestador desactivado' : 'Prestador activado');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Prestadores de salud (IPS)</h2>
          <p className="text-sm text-gray-500">Clínicas, hospitales y laboratorios que aparecen al agendar una cita</p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={openCreate}>
          Nuevo prestador
        </Button>
      </div>

      <div className="max-w-sm">
        <Input placeholder="Buscar por nombre, ciudad o especialidad…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar prestador" />
      </div>

      {isLoading ? (
        <Spinner centered />
      ) : !providers?.length ? (
        <EmptyState
          icon={<Building2 size={24} />}
          title={debounced ? 'Sin resultados' : 'Sin prestadores'}
          description={debounced ? 'Prueba con otro término de búsqueda' : 'Registra el primer prestador para poder elegirlo al agendar citas'}
          action={debounced ? undefined : { label: 'Nuevo prestador', onClick: openCreate }}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Ciudad</TableHead>
              <TableHead>Especialidad</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead align="right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {providers.map((p) => (
              <TableRow key={p.id} zebra>
                <TableCell className="font-medium text-gray-900">{p.name}</TableCell>
                <TableCell className="text-gray-600">{p.type}</TableCell>
                <TableCell className="text-gray-600">{p.city ?? '—'}</TableCell>
                <TableCell className="text-gray-600">{p.specialty ?? '—'}</TableCell>
                <TableCell>
                  <button type="button" onClick={() => void toggleActive(p)} aria-label={p.isActive ? `Desactivar ${p.name}` : `Activar ${p.name}`}>
                    <Badge variant={p.isActive ? 'success' : 'muted'}>{p.isActive ? 'Activo' : 'Inactivo'}</Badge>
                  </button>
                </TableCell>
                <TableCell align="right">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(p)} className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600" aria-label={`Editar ${p.name}`}>
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => setConfirmDelete(p)} className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600" aria-label={`Eliminar ${p.name}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <datalist id="provider-cities">
        {CITIES.map((c) => <option key={c} value={c} />)}
      </datalist>
      <datalist id="provider-specialties">
        {SPECIALTIES.map((s) => <option key={s} value={s} />)}
      </datalist>

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false })}
        title={modal.editing ? 'Editar prestador' : 'Nuevo prestador'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModal({ open: false })}>Cancelar</Button>
            <Button isLoading={isSubmitting} onClick={handleSubmit(onSubmit)}>{modal.editing ? 'Guardar cambios' : 'Crear prestador'}</Button>
          </>
        }
      >
        <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="sm:col-span-2">
            <Input label="Nombre" error={errors.name?.message} required {...register('name')} />
          </div>
          <Select label="Tipo" options={PROVIDER_TYPE_OPTIONS} placeholder="Selecciona el tipo" error={errors.type?.message} required {...register('type')} />
          <Input label="Ciudad" list="provider-cities" autoComplete="off" error={errors.city?.message} {...register('city')} />
          <Input label="Especialidad" list="provider-specialties" autoComplete="off" hint="Opcional" error={errors.specialty?.message} {...register('specialty')} />
          <Input label="Teléfono" type="tel" error={errors.phone?.message} {...register('phone')} />
          <Input label="Correo" type="email" error={errors.email?.message} {...register('email')} />
          <Input label="Dirección" error={errors.address?.message} {...register('address')} />
          <label className="flex items-center gap-2 text-sm text-gray-700 sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300" {...register('isActive')} />
            Disponible al agendar citas
          </label>
        </form>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Eliminar prestador"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancelar</Button>
            <Button variant="destructive" isLoading={remove.isPending} onClick={() => confirmDelete && void handleDelete(confirmDelete)}>
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          ¿Eliminar <strong>{confirmDelete?.name}</strong>? Si ya tiene citas, desactívalo en su lugar.
        </p>
      </Modal>
    </div>
  );
}
