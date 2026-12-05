'use client';

import { Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import type { ActionResult } from '@/lib/server/result';

interface Props {
  triggerLabel: string;
  title: string;
  description: string;
  submitLabel?: string;
  children: ReactNode;
  onSubmit: (form: FormData) => Promise<ActionResult<unknown>>;
}

export function FormDialog({ triggerLabel, title, description, submitLabel = 'Lưu', children, onSubmit }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    start(async () => {
      const result = await onSubmit(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setError(''); }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm"><Pencil aria-hidden="true" />{triggerLabel}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {children}
          <p role="alert" className="min-h-5 text-sm font-medium text-destructive">{error}</p>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Hủy</Button></DialogClose>
            <Button type="submit" disabled={pending}>{pending ? 'Đang lưu…' : submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
