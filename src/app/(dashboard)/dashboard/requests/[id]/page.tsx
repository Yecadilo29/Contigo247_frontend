'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  useRequest,
  useRequestComments,
  useRequestTimeline,
  useAddComment,
  useSubmitRequest,
  useTransitionRequest,
  useCancelRequest,
  useDocuments,
} from '@/lib/queries';
import { getErrorMessage } from '@/lib/api';
import { availableTransitions, TRANSITION_LABEL } from '@/lib/request-flow';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { formatDateTime, getRequestStatus, getPriority, formatFileSize } from '@/lib/utils';
import { useAuthStore } from '@/hooks/useAuth';
import type { RequestStatus } from '@/types/api';

interface Props {
  params: Promise<{ id: string }>;
}

export default function RequestDetailPage({ params }: Props) {
  const { id } = use(params);
  const user = useAuthStore((s) => s.user);
  const isAdvisor = useAuthStore((s) => s.isAdvisor());

  const { data: request, isLoading, isError } = useRequest(id);
  const { data: comments } = useRequestComments(id);
  const { data: timeline } = useRequestTimeline(id);
  const { data: docs } = useDocuments({ requestId: id, limit: 20 });

  const addComment = useAddComment();
  const submit = useSubmitRequest();
  const transition = useTransitionRequest();
  const cancel = useCancelRequest();

  const [comment, setComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [note, setNote] = useState('');

  if (isLoading) return <Spinner centered />;
  if (isError || !request) return <p className="text-gray-500">Solicitud no encontrada.</p>;

  const statusInfo = getRequestStatus(request.status);
  const priorityInfo = getPriority(request.priority);
  const isOwner = request.userId === user?.id;
  const actions = availableTransitions(request.status, isOwner, user?.roles ?? []);
  const closed = request.status === 'CLOSED' || request.status === 'CANCELLED';
  const busy = submit.isPending || transition.isPending || cancel.isPending;

  async function run(to: RequestStatus) {
    try {
      if (to === 'SUBMITTED') await submit.mutateAsync(id);
      else if (to === 'CANCELLED') await cancel.mutateAsync({ id, reason: note || undefined });
      else await transition.mutateAsync({ id, toStatus: to, note: note || undefined });
      setNote('');
      toast.success('Solicitud actualizada');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleAddComment() {
    if (!comment.trim()) return;
    try {
      await addComment.mutateAsync({ requestId: id, content: comment, isInternal });
      setComment('');
      setIsInternal(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold text-gray-900">{request.title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusInfo.variant as 'default'}>{statusInfo.label}</Badge>
          <Badge variant={priorityInfo.variant as 'default'}>{priorityInfo.label}</Badge>
          <span className="text-xs text-gray-500">{request.categoryName}</span>
          <span className="text-xs text-gray-400">{formatDateTime(request.createdAt)}</span>
        </div>
        {request.assignedToName && <p className="text-xs text-gray-500">Asesor: {request.assignedToName}</p>}
        {isAdvisor && request.requesterName && <p className="text-xs text-gray-500">Solicitante: {request.requesterName}</p>}
      </div>

      {/* Actions */}
      {!closed && actions.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-6">
            <Textarea
              label="Nota (opcional)"
              placeholder="Añade contexto para el historial…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={500}
            />
            <div className="flex flex-wrap gap-2">
              {actions.map((to) => (
                <Button
                  key={to}
                  size="sm"
                  variant={to === 'CANCELLED' ? 'destructive' : to === 'SUBMITTED' ? 'primary' : 'outline'}
                  disabled={busy}
                  onClick={() => void run(to)}
                >
                  {TRANSITION_LABEL[to] ?? to}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Descripción</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm text-gray-700">{request.description}</p>
          {request.cancelReason && <p className="mt-3 text-sm text-red-600">Motivo de cancelación: {request.cancelReason}</p>}
        </CardContent>
      </Card>

      {/* Documents */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Documentos ({request.documentsCount})</CardTitle>
            {!closed && (
              <Link href={`/dashboard/documents?requestId=${id}`} className="text-sm font-medium text-blue-600 hover:underline">
                Adjuntar
              </Link>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {docs?.items.length ? (
            <ul className="divide-y divide-gray-100">
              {docs.items.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="truncate text-gray-800">{d.name}</span>
                  <span className="ml-4 whitespace-nowrap text-xs text-gray-400">{formatFileSize(d.sizeBytes)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-2 text-center text-sm text-gray-400">Sin documentos adjuntos</p>
          )}
        </CardContent>
      </Card>

      {/* Timeline */}
      {timeline && timeline.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Historial de cambios</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative flex flex-col gap-4 border-l border-gray-200">
              {timeline.map((entry) => (
                <li key={entry.id} className="ml-4">
                  <div className="absolute -left-1.5 mt-1 h-3 w-3 rounded-full border-2 border-white bg-blue-500" />
                  <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-medium text-gray-900">
                      {entry.fromStatus ? `${getRequestStatus(entry.fromStatus).label} → ` : ''}
                      {getRequestStatus(entry.toStatus).label}
                    </p>
                    {entry.note && <p className="text-sm text-gray-500">{entry.note}</p>}
                    <span className="text-xs text-gray-400">
                      {entry.actorName ? `${entry.actorName} · ` : ''}
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Comments (React escapes the text: no HTML is ever rendered from user content) */}
      <Card>
        <CardHeader>
          <CardTitle>Comentarios</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {comments && comments.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {comments.map((c) => (
                <li key={c.id} className={`rounded-lg px-4 py-3 ${c.isInternal ? 'border border-amber-200 bg-amber-50' : 'bg-gray-50'}`}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-700">
                      {c.authorId === user?.id ? 'Tú' : c.authorName}
                      {c.isInternal && ' (interno)'}
                    </span>
                    <span className="text-xs text-gray-400">{formatDateTime(c.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-gray-800">{c.content}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-center text-sm text-gray-400">Sin comentarios aún</p>
          )}

          {!closed && request.status !== 'DRAFT' && (
            <div className="flex flex-col gap-2 border-t border-gray-100 pt-4">
              <Textarea
                label="Agregar comentario"
                placeholder="Escribe tu comentario…"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                maxLength={2000}
              />
              {isAdvisor && (
                <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
                  <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="rounded" />
                  Nota interna (solo visible para asesores)
                </label>
              )}
              <Button size="sm" className="self-end" disabled={!comment.trim()} isLoading={addComment.isPending} onClick={() => void handleAddComment()}>
                Enviar
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
