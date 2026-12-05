'use client';

import { Printer } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';

function useLightThemeWhilePrinting() {
  useEffect(() => {
    const root = document.documentElement;
    let wasDark = false;
    const before = () => {
      wasDark = root.classList.contains('dark');
      root.classList.remove('dark');
    };
    const after = () => {
      if (wasDark) root.classList.add('dark');
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
}

export function PrintButton() {
  useLightThemeWhilePrinting();
  return (
    <Button type="button" onClick={() => window.print()}>
      <Printer aria-hidden="true" />In hoặc lưu PDF
    </Button>
  );
}
