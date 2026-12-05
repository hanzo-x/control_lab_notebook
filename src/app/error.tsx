'use client';

import { useEffect } from 'react';

import { EmptyState } from '@/components/app/EmptyState';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Lỗi trang:', error.digest ?? 'không có mã');
  }, [error]);
  return (
    <EmptyState
      image="error-500" headingLevel={1} title="Có lỗi xảy ra"
      action={<Button onClick={reset}>Thử lại</Button>}
    >
      <p>Máy chủ chưa xử lý được yêu cầu. Bạn hãy thử lại sau ít phút.</p>
      {error.digest && <p className="mt-2 text-sm">Mã lỗi: <code>{error.digest}</code></p>}
    </EmptyState>
  );
}
