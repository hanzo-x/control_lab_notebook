'use client';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="vi">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', lineHeight: 1.6 }}>
        <h1>Có lỗi xảy ra</h1>
        <p>Ứng dụng chưa tải được. Bạn hãy thử lại sau ít phút.</p>
        <button type="button" onClick={reset} style={{ padding: '0.5rem 1rem' }}>Thử lại</button>
      </body>
    </html>
  );
}
