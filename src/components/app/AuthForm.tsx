'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/auth-client';

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'Email hoặc mật khẩu chưa đúng.',
  USER_ALREADY_EXISTS: 'Email này đã có tài khoản. Hãy đăng nhập.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Email này đã có tài khoản. Hãy đăng nhập.',
  PASSWORD_TOO_SHORT: 'Mật khẩu cần ít nhất 8 ký tự.',
  INVALID_EMAIL: 'Email chưa đúng định dạng.',
};

function readableError(error: { code?: string; status?: number }): string {
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.status === 429) return 'Bạn thử quá nhiều lần. Hãy đợi một lúc rồi thử lại.';
  return 'Chưa hoàn tất được. Bạn hãy kiểm tra thông tin và thử lại.';
}

interface Props {
  mode: 'login' | 'signup';
  next: string;
  githubEnabled: boolean;
}

export function AuthForm({ mode, next, githubEnabled }: Props) {
  const router = useRouter();
  const ids = { name: useId(), email: useId(), password: useId(), error: useId() };
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    setError('');
    setBusy(true);
    try {
      const result = signup
        ? await authClient.signUp.email({ name: String(form.get('name') ?? '').trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(readableError(result.error));
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError('Không kết nối được máy chủ. Bạn hãy thử lại.');
    } finally {
      setBusy(false);
    }
  }

  async function github() {
    setBusy(true);
    setError('');
    try {
      await authClient.signIn.social({ provider: 'github', callbackURL: next });
    } catch {
      setError('Không mở được trang đăng nhập GitHub.');
      setBusy(false);
    }
  }

  const card = (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">{signup ? 'Tạo tài khoản' : 'Đăng nhập'}</CardTitle>
        <CardDescription>
          {signup ? 'Dùng email trường để giảng viên nhận ra bạn.' : 'Đăng nhập để xem bài thí nghiệm và nộp Run.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={submit} className="space-y-4" noValidate={false}>
          {signup && (
            <div className="space-y-2">
              <Label htmlFor={ids.name}>Họ và tên</Label>
              <Input id={ids.name} name="name" autoComplete="name" required minLength={2} maxLength={80} />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor={ids.email}>Email</Label>
            <Input id={ids.email} name="email" type="email" autoComplete="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor={ids.password}>Mật khẩu</Label>
            <Input
              id={ids.password} name="password" type="password" required minLength={8} maxLength={128}
              autoComplete={signup ? 'new-password' : 'current-password'}
              aria-describedby={signup ? ids.password + '-hint' : undefined}
            />
            {signup && <p id={ids.password + '-hint'} className="text-sm text-muted-foreground">Ít nhất 8 ký tự.</p>}
          </div>
          <p id={ids.error} role="alert" className="min-h-5 text-sm font-medium text-destructive">{error}</p>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Đang xử lý…' : signup ? 'Tạo tài khoản' : 'Đăng nhập'}
          </Button>
        </form>
        {githubEnabled && (
          <Button type="button" variant="outline" className="w-full" onClick={github} disabled={busy}>
            Tiếp tục với GitHub
          </Button>
        )}
        <p className="text-sm text-muted-foreground">
          {signup ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
          <Link className="font-medium text-primary underline underline-offset-4" href={signup ? '/login' : '/signup'}>
            {signup ? 'Đăng nhập' : 'Tạo tài khoản'}
          </Link>
        </p>
      </CardContent>
    </Card>
  );

  if (signup) return card;
  return (
    <div className="mx-auto grid w-full max-w-4xl items-center gap-8 md:grid-cols-2">
      {card}
      <Image
        src="/illustrations/dang-nhap.png" alt="" width={640} height={640} sizes="(min-width: 768px) 400px, 1px"
        className="mx-auto hidden h-auto w-full max-w-sm md:block dark:brightness-150"
      />
    </div>
  );
}
