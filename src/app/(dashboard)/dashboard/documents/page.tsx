'use client';

import { Suspense, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, FolderOpen, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useDocuments,
  useUploadDocument,
  useDownloadDocument,
  useDeleteDocument,
  useBeneficiaries,
} from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { DOCUMENT_TYPE_LABEL, formatDate, formatFileSize } from '@/lib/utils';
import { useAuthStore } from '@/hooks/useAuth';

const TYPE_OPTIONS = Object.entries(DOCUMENT_TYPE_LABEL).map(([value, label]) => ({ value, label }));
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx';
const MAX_MB = 10; // the server enforces its own limit; this is only the early, friendly check

function DocumentsContent() {
  const params = useSearchParams();
  const requestId = params.get('requestId') ?? undefined;
  const userId = useAuthStore((s) => s.user?.id);

  const [page, setPage] = useState(1);
  const [type, setType] = useState('OTHER');
  const [name, setName] = useState('');
  const [beneficiaryId, setBeneficiaryId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useDocuments({ page, limit: 10, requestId });
  const { data: beneficiaries } = useBeneficiaries({ limit: 50 });
  const upload = useUploadDocument();
  const download = useDownloadDocument();
  const remove = useDeleteDocument();

  function pick(f: File | null) {
    if (f && f.size > MAX_MB * 1024 * 1024) {
      toast.error(`El archivo supera ${MAX_MB} MB`);
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setFile(f);
    if (f && !name) setName(f.name.replace(/\.[^.]+$/, '').slice(0, 200));
  }

  async function handleUpload() {
    if (!file) return;
    try {
      await upload.mutateAsync({ file, type, name: name.trim() || file.name, requestId, beneficiaryId: beneficiaryId || undefined });
      toast.success('Documento subido');
      setFile(null);
      setName('');
      if (fileInput.current) fileInput.current.value = '';
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDownload(id: string) {
    try {
      const url = await download.mutateAsync(id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este documento?')) return;
    try {
      await remove.mutateAsync(id);
      toast.success('Documento eliminado');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Documentos</h2>
        <p className="text-sm text-gray-500">
          {requestId ? 'Documentos de esta solicitud' : 'Órdenes, autorizaciones y resultados organizados en un solo lugar'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Subir documento</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select label="Tipo" options={TYPE_OPTIONS} value={type} onChange={(e) => setType(e.target.value)} />
            <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} placeholder="Ej: Orden de resonancia" />
            <Select
              label="Beneficiario"
              placeholder="Yo mismo (titular)"
              options={beneficiaries?.items.map((b) => ({ value: b.id, label: `${b.firstName} ${b.lastName}` })) ?? []}
              value={beneficiaryId}
              onChange={(e) => setBeneficiaryId(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              onChange={(e) => pick(e.target.files?.[0] ?? null)}
              className="text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-gray-200"
              aria-label="Archivo"
            />
            <Button leftIcon={<Upload size={16} />} disabled={!file} isLoading={upload.isPending} onClick={() => void handleUpload()}>
              Subir
            </Button>
            <span className="text-xs text-gray-400">PDF, imágenes o Word · máx. {MAX_MB} MB</span>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <SkeletonTable rows={5} cols={5} />
      ) : !data?.items.length ? (
        <EmptyState icon={<FolderOpen size={24} />} title="Sin documentos" description="Sube tu primer documento para tenerlo siempre a la mano" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Tamaño</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((d) => (
                <TableRow key={d.id} zebra>
                  <TableCell className="font-medium text-gray-900">{d.name}</TableCell>
                  <TableCell>{DOCUMENT_TYPE_LABEL[d.type] ?? d.type}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatFileSize(d.sizeBytes)}</TableCell>
                  <TableCell className="whitespace-nowrap text-gray-500">{formatDate(d.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" leftIcon={<Download size={14} />} onClick={() => void handleDownload(d.id)}>
                        Ver
                      </Button>
                      {d.userId === userId && (
                        <Button size="sm" variant="ghost" aria-label="Eliminar" onClick={() => void handleDelete(d.id)}>
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} totalPages={data.meta.totalPages} total={data.meta.total} limit={10} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense>
      <DocumentsContent />
    </Suspense>
  );
}
