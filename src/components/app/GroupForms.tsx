'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, useTransition, type FormEvent } from 'react';

import { createGroupAction, joinGroupAction } from '@/app/actions/groups';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function GroupForms() {
  const router = useRouter();
  const ids = { name: useId(), code: useId(), nameError: useId(), codeError: useId() };
  const [pending, start] = useTransition();
  const [message, setMessage] = useState('');
  const [error, setError] = useState<{ form: 'create' | 'join'; text: string } | null>(null);

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get('name') ?? '').trim();
    setMessage('');
    setError(null);
    start(async () => {
      const result = await createGroupAction({ name });
      if (!result.ok) return setError({ form: 'create', text: result.fieldErrors?.name?.[0] ?? result.error });
      form.reset();
      setMessage(`Đã tạo nhóm. Mã mời của nhóm là ${result.data.code}. Hãy gửi mã này cho các bạn cùng nhóm.`);
      router.refresh();
    });
  }

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const code = String(new FormData(form).get('code') ?? '').trim();
    setMessage('');
    setError(null);
    start(async () => {
      const result = await joinGroupAction({ code });
      if (!result.ok) return setError({ form: 'join', text: result.fieldErrors?.code?.[0] ?? result.error });
      form.reset();
      setMessage(`Đã vào nhóm ${result.data.name}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-8 md:grid-cols-2">
        <form onSubmit={create} className="space-y-3" noValidate>
          <h2 className="text-lg font-semibold">Tạo nhóm mới</h2>
          <div className="space-y-2">
            <Label htmlFor={ids.name}>Tên nhóm</Label>
            <Input
              id={ids.name} name="name" required maxLength={80} autoComplete="off"
              aria-invalid={error?.form === 'create'} aria-describedby={error?.form === 'create' ? ids.nameError : undefined}
            />
            {error?.form === 'create' && <p id={ids.nameError} role="alert" className="text-sm text-destructive">{error.text}</p>}
          </div>
          <Button type="submit" disabled={pending}>Tạo nhóm</Button>
        </form>
        <form onSubmit={join} className="space-y-3" noValidate>
          <h2 className="text-lg font-semibold">Vào nhóm bằng mã mời</h2>
          <div className="space-y-2">
            <Label htmlFor={ids.code}>Mã mời</Label>
            <Input
              id={ids.code} name="code" required maxLength={120} autoComplete="off" autoCapitalize="characters" spellCheck={false}
              className="font-mono uppercase"
              aria-invalid={error?.form === 'join'} aria-describedby={error?.form === 'join' ? ids.codeError : undefined}
            />
            {error?.form === 'join' && <p id={ids.codeError} role="alert" className="text-sm text-destructive">{error.text}</p>}
          </div>
          <Button type="submit" variant="outline" disabled={pending}>Vào nhóm</Button>
        </form>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm">{message}</p>
    </div>
  );
}
