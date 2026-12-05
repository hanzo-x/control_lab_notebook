import type { Metadata } from 'next';

import { AccountForms } from '@/components/app/AccountForms';
import { Badge } from '@/components/ui/badge';
import { requireUser } from '@/lib/dal';

export const metadata: Metadata = { title: 'Tài khoản' };

export default async function AccountPage() {
  const user = await requireUser();
  const instructor = user.role === 'INSTRUCTOR';
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">Tài khoản của bạn</h1>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>{user.email}</span>
          <Badge variant={instructor ? 'default' : 'secondary'}>{instructor ? 'Giảng viên' : 'Sinh viên'}</Badge>
        </p>
        <p className="text-sm text-muted-foreground">
          Vai trò do hệ thống gán theo email nên không tự đổi được. Bạn có thể đổi tên hiển thị và mật khẩu ở dưới.
        </p>
      </header>
      <AccountForms name={user.name} email={user.email} />
    </div>
  );
}
