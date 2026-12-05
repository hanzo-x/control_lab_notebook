'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';

import { reviewRunAction } from '@/app/actions/runs';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { RunStatusValue } from '@/lib/domain/status';

export function ReviewControls({ runId, status, note }: { runId: string; status: RunStatusValue; note: string | null }) {
  const router = useRouter();
  const noteId = useId();
  const [text, setText] = useState(note ?? '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  function review(next: 'APPROVED' | 'FLAGGED') {
    setMessage('');
    setError('');
    start(async () => {
      const result = await reviewRunAction({ runId, status: next, note: text.trim() || undefined });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(next === 'APPROVED' ? 'Đã duyệt Run.' : 'Đã đánh dấu Nghi ngờ.');
      router.refresh();
    });
  }

  return (
    <section aria-labelledby={noteId + '-title'} className="space-y-3 rounded-lg border bg-card p-4">
      <h2 id={noteId + '-title'} className="font-semibold">Duyệt Run</h2>
      <div className="space-y-2">
        <Label htmlFor={noteId}>Ghi chú của giảng viên (không bắt buộc)</Label>
        <Textarea id={noteId} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={2} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => review('APPROVED')} disabled={pending || status === 'APPROVED'}>Duyệt Run</Button>
        <Button type="button" variant="outline" onClick={() => review('FLAGGED')} disabled={pending || status === 'FLAGGED'}>Đánh dấu Nghi ngờ</Button>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{message}</p>
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
    </section>
  );
}
