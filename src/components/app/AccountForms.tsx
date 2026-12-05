'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/auth-client';

const PASSWORD_MESSAGES: Record<string, string> = {
  INVALID_PASSWORD: 'Mật khẩu hiện tại chưa đúng.',
  PASSWORD_TOO_SHORT: 'Mật khẩu mới cần ít nhất 8 ký tự.',
  PASSWORD_TOO_LONG: 'Mật khẩu mới quá dài (tối đa 128 ký tự).',
  CREDENTIAL_ACCOUNT_NOT_FOUND: 'Tài khoản này đăng nhập bằng GitHub nên không có mật khẩu để đổi.',
};

function readable(error: { code?: string; status?: number }): string {
  if (error.code && PASSWORD_MESSAGES[error.code]) return PASSWORD_MESSAGES[error.code];
  if (error.status === 429) return 'Bạn thử quá nhiều lần. Hãy đợi một lúc rồi thử lại.';
  return 'Chưa lưu được. Bạn hãy kiểm tra thông tin và thử lại.';
}

interface Feedback { kind: 'ok' | 'error'; text: string }

function FeedbackLine({ feedback }: { feedback: Feedback | null }) {
  if (!feedback) return <p className="min-h-5" />;
  return feedback.kind === 'ok'
    ? <p role="status" className="min-h-5 text-sm font-medium text-success-foreground">{feedback.text}</p>
    : <p role="alert" className="min-h-5 text-sm font-medium text-destructive">{feedback.text}</p>;
}

export function AccountForms({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const ids = { name: useId(), current: useId(), next: useId(), again: useId(), hint: useId() };
  const [nameFeedback, setNameFeedback] = useState<Feedback | null>(null);
  const [passwordFeedback, setPasswordFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState<'name' | 'password' | null>(null);

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    setNameFeedback(null);
    setBusy('name');
    try {
      const result = await authClient.updateUser({ name: value });
      if (result.error) {
        setNameFeedback({ kind: 'error', text: readable(result.error) });
        return;
      }
      setNameFeedback({ kind: 'ok', text: 'Đã lưu tên mới.' });
      router.refresh();
    } catch {
      setNameFeedback({ kind: 'error', text: 'Không kết nối được máy chủ. Bạn hãy thử lại.' });
    } finally {
      setBusy(null);
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const currentPassword = String(form.get('current') ?? '');
    const newPassword = String(form.get('next') ?? '');
    setPasswordFeedback(null);
    if (newPassword !== String(form.get('again') ?? '')) {
      setPasswordFeedback({ kind: 'error', text: 'Hai ô mật khẩu mới chưa giống nhau. Hãy nhập lại.' });
      return;
    }
    setBusy('password');
    try {
      const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (result.error) {
        setPasswordFeedback({ kind: 'error', text: readable(result.error) });
        return;
      }
      formElement.reset();
      setPasswordFeedback({ kind: 'ok', text: 'Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.' });
    } catch {
      setPasswordFeedback({ kind: 'error', text: 'Không kết nối được máy chủ. Bạn hãy thử lại.' });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Thông tin cá nhân</CardTitle>
          <CardDescription>Tên này hiện ở góc trên và trên các Run của nhóm bạn.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveName} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={ids.name}>Họ và tên</Label>
              <Input id={ids.name} name="name" defaultValue={name} required minLength={2} maxLength={80} autoComplete="name" />
            </div>
            <p className="text-sm text-muted-foreground">Email đăng nhập: <span className="font-medium text-foreground">{email}</span> (không đổi được).</p>
            <FeedbackLine feedback={nameFeedback} />
            <Button type="submit" disabled={busy !== null}>{busy === 'name' ? 'Đang lưu…' : 'Lưu tên'}</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Đổi mật khẩu</CardTitle>
          <CardDescription>Sau khi đổi, các thiết bị khác sẽ bị đăng xuất.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={savePassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={ids.current}>Mật khẩu hiện tại</Label>
              <Input id={ids.current} name="current" type="password" required autoComplete="current-password" maxLength={128} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={ids.next}>Mật khẩu mới</Label>
              <Input id={ids.next} name="next" type="password" required minLength={8} maxLength={128} autoComplete="new-password" aria-describedby={ids.hint} />
              <p id={ids.hint} className="text-sm text-muted-foreground">Ít nhất 8 ký tự.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor={ids.again}>Nhập lại mật khẩu mới</Label>
              <Input id={ids.again} name="again" type="password" required minLength={8} maxLength={128} autoComplete="new-password" />
            </div>
            <FeedbackLine feedback={passwordFeedback} />
            <Button type="submit" disabled={busy !== null}>{busy === 'password' ? 'Đang đổi…' : 'Đổi mật khẩu'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
