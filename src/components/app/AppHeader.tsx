import Image from 'next/image';
import Link from 'next/link';

import { NavLinks } from '@/components/app/NavLinks';
import { SignOutButton } from '@/components/app/SignOutButton';
import { ThemeToggle } from '@/components/app/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { getSessionUser } from '@/lib/dal';

export async function AppHeader() {
  const user = await getSessionUser();
  return (
    <header className="border-b bg-card print:hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href={user ? '/tasks' : '/'} className="flex items-center gap-2 rounded-md font-semibold">
          <Image src="/logo.svg" alt="" width={32} height={32} priority />
          <span>Control Lab Notebook</span>
        </Link>
        {user && <NavLinks />}
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <span className="flex items-center gap-2 text-sm">
                <span className="max-w-40 truncate" title={user.email}>{user.name}</span>
                <Badge variant={user.role === 'INSTRUCTOR' ? 'default' : 'secondary'}>
                  {user.role === 'INSTRUCTOR' ? 'Giảng viên' : 'Sinh viên'}
                </Badge>
              </span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>Đăng nhập</Link>
              <Link href="/signup" className={buttonVariants({ size: 'sm' })}>Tạo tài khoản</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
