import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app/AppHeader';

import './globals.css';

const siteUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Control Lab Notebook', template: '%s · Control Lab Notebook' },
  description: 'Sổ thí nghiệm điều khiển: tải CSV, vẽ đồ thị kiểu Scope, tính chỉ số STEP và TRACKING, so sánh các nhóm cùng bài và đánh dấu số liệu lệch bất thường.',
  openGraph: {
    title: 'Control Lab Notebook',
    description: 'Sổ thí nghiệm điều khiển cho môn PHY10615.',
    images: [{ url: '/share-preview.png', width: 1200, height: 630, alt: 'Control Lab Notebook' }],
    locale: 'vi_VN',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f8f9' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1a1f' },
  ],
};

const themeScript = `try{var t=localStorage.getItem('cln-theme');var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="skip-link">Bỏ qua đến nội dung chính</a>
        <AppHeader />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-6 outline-none">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 pb-8 pt-4 text-sm text-muted-foreground print:hidden">
          <span>Control Lab Notebook · Môn PHY10615</span>
          <Link href="/gioi-thieu" className="underline underline-offset-4 hover:text-foreground">Giới thiệu và kỹ thuật</Link>
        </footer>
      </body>
    </html>
  );
}
