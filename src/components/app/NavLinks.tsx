'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/tasks', label: 'Bài thí nghiệm' },
  { href: '/groups', label: 'Nhóm' },
  { href: '/account', label: 'Tài khoản' },
] as const;

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
      {LINKS.map((link) => {
        const active = pathname === link.href || pathname.startsWith(link.href + '/')
          || (link.href === '/tasks' && pathname.startsWith('/runs'));
        return (
          <Link
            key={link.href} href={link.href} aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
              active && 'bg-accent text-accent-foreground',
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
