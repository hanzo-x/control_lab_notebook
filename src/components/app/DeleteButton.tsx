'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import type { ActionResult } from '@/lib/server/result';

interface Props {
  label: string;
  title: string;
  description: string;
  onConfirm: () => Promise<ActionResult<unknown>>;
  redirectTo: string;
  confirmLabel?: string;
  pendingLabel?: string;
}

export function DeleteButton({ label, title, description, onConfirm, redirectTo, confirmLabel = 'Xóa', pendingLabel = 'Đang xóa…' }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  function confirm() {
    setError('');
    start(async () => {
      const result = await onConfirm();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.push(redirectTo);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setError(''); }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm"><Trash2 aria-hidden="true" />{label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <p role="alert" className="min-h-5 text-sm font-medium text-destructive">{error}</p>
        <DialogFooter>
          <DialogClose asChild><Button type="button" variant="outline">Hủy</Button></DialogClose>
          <Button type="button" variant="destructive" onClick={confirm} disabled={pending}>
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
