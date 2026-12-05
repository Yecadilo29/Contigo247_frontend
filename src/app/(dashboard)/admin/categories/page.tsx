'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAdminCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import type { AdminCategory } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean(),
});
type FormData = z.infer<typeof schema>;

export default function CategoriesPage() {
  const { data: categories, isLoading } = useAdminCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [modal, setModal] = useState<{ open: boolean; editing?: AdminCategory }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState<AdminCategory | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { isActive: true } });

  function openCreate() {
    reset({ name: '', description: '', isActive: true });
    setModal({ open: true });
  }

  function openEdit(cat: AdminCategory) {
    reset({ name: cat.name, description: cat.description ?? '', isActive: cat.isActive });
    setModal({ open: true, editing: cat });
  }

  async function onSubmit(data: FormData) {
    try {
      const payload = { name: data.name, description: data.description || undefined, isActive: data.isActive };
      if (modal.editing) await updateCategory.mutateAsync({ id: modal.editing.id, data: payload });
      else await createCategory.mutateAsync(payload);
      toast.success('Categoría guardada');
      setModal({ open: false });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDelete(cat: AdminCategory) {
    try {
      await deleteCategory.mutateAsync(cat.id);
      toast.success('Categoría eliminada');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmDelete(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Categorías</h2>
          <p className="text-sm text-gray-500">Gestiona las categorías de solicitudes</p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={openCreate}>
          Nueva categoría
        </Button>
      </div>

      {isLoading ? (
        <Spinner centered />
      ) : !categories?.length ? (
        <EmptyState icon={<Tag size={24} />} title="Sin categorías" description="Crea la primera categoría para organizar las solicitudes" action={{ label: 'Nueva categoría', onClick: openCreate }} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead align="right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((cat) => (
              <TableRow key={cat.id} zebra>
                <TableCell className="font-medium text-gray-900">{cat.name}</TableCell>
                <TableCell className="text-gray-500">{cat.description ?? '—'}</TableCell>
                <TableCell>
                  <Badge variant={cat.isActive ? 'success' : 'muted'}>{cat.isActive ? 'Activa' : 'Inactiva'}</Badge>
                </TableCell>
                <TableCell align="right">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(cat)} className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600" aria-label={`Editar ${cat.name}`}>
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => setConfirmDelete(cat)} className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600" aria-label={`Eliminar ${cat.name}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false })}
        title={modal.editing ? 'Editar categoría' : 'Nueva categoría'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModal({ open: false })}>Cancelar</Button>
            <Button isLoading={isSubmitting} onClick={handleSubmit(onSubmit)}>{modal.editing ? 'Guardar cambios' : 'Crear categoría'}</Button>
          </>
        }
      >
        <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit(onSubmit)}>
          <Input label="Nombre" error={errors.name?.message} required {...register('name')} />
          <Input label="Descripción" hint="Opcional" error={errors.description?.message} {...register('description')} />
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300" {...register('isActive')} />
            Visible al crear solicitudes
          </label>
        </form>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Eliminar categoría"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancelar</Button>
            <Button variant="destructive" isLoading={deleteCategory.isPending} onClick={() => confirmDelete && void handleDelete(confirmDelete)}>
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          ¿Eliminar la categoría <strong>{confirmDelete?.name}</strong>? Si ya tiene solicitudes, desactívala en su lugar.
        </p>
      </Modal>
    </div>
  );
}
