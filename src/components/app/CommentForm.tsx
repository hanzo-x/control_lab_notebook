'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, useTransition, type FormEvent } from 'react';

import { createCommentAction } from '@/app/actions/runs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export function CommentForm({ runId }: { runId: string }) {
  const router = useRouter();
  const ids = { body: useId(), anchor: useId() };
  const [body, setBody] = useState('');
  const [anchor, setAnchor] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setError('');
    const anchorValue = anchor.trim() === '' ? undefined : Number(anchor.replace(',', '.'));
    if (anchorValue !== undefined && (!Number.isFinite(anchorValue) || anchorValue < 0)) {
      setError('Mốc thời gian phải là số không âm.');
      return;
    }
    const sent = { body, anchor };
    setBody('');
    setAnchor('');
    start(async () => {
      const result = await createCommentAction({ runId, body: sent.body, tAnchor: anchorValue });
      if (!result.ok) {
        setBody((current) => (current === '' ? sent.body : current));
        setAnchor((current) => (current === '' ? sent.anchor : current));
        setError(result.error);
        return;
      }
      setMessage('Đã gửi bình luận.');
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor={ids.body}>Viết bình luận</Label>
        <Textarea id={ids.body} value={body} onChange={(e) => setBody(e.target.value)} required maxLength={1000} rows={3} />
      </div>
      <div className="space-y-2 sm:max-w-xs">
        <Label htmlFor={ids.anchor}>Gắn vào thời điểm (giây, không bắt buộc)</Label>
        <Input id={ids.anchor} value={anchor} onChange={(e) => setAnchor(e.target.value)} inputMode="decimal" placeholder="1,25" />
      </div>
      <Button type="submit" disabled={pending || !body.trim()}>{pending ? 'Đang gửi…' : 'Gửi bình luận'}</Button>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{message}</p>
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
    </form>
  );
}
