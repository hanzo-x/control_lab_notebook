import Image from 'next/image';
import type { ReactNode } from 'react';

export const ILLUSTRATIONS = [
  'empty-no-labs', 'empty-no-runs', 'empty-drop-csv', 'empty-no-group', 'error-404', 'error-500',
  'empty-no-comments', 'empty-no-flagged', 'empty-compare', 'upload-thanh-cong', 'upload-loi-csv', 'dang-nhap',
] as const;
type Illustration = (typeof ILLUSTRATIONS)[number];

interface Props {
  image: Illustration;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  headingLevel?: 1 | 2 | 3;
  size?: 'md' | 'sm';
}

export function EmptyState({ image, title, children, action, headingLevel = 2, size = 'md' }: Props) {
  const Heading = headingLevel === 1 ? 'h1' : headingLevel === 3 ? 'h3' : 'h2';
  return (
    <section className={size === 'sm' ? 'mx-auto flex max-w-md flex-col items-center gap-2 py-4 text-center' : 'mx-auto flex max-w-md flex-col items-center gap-3 py-8 text-center'}>
      <Image src={`/illustrations/${image}.png`} alt="" width={240} height={240} className={size === 'sm' ? 'h-auto w-28 sm:w-32 dark:brightness-150' : 'h-auto w-48 sm:w-60 dark:brightness-150'} />
      <Heading className={size === 'sm' ? 'text-lg font-semibold' : 'text-xl font-semibold'}>{title}</Heading>
      {children && <div className="text-muted-foreground">{children}</div>}
      {action && <div className="pt-2">{action}</div>}
    </section>
  );
}
