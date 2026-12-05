import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CompareView } from '@/components/app/CompareView';
import { ModeBadge } from '@/components/app/StatusBadge';
import { requireUser } from '@/lib/dal';
import { MAX_COMPARE_RUNS } from '@/lib/limits';
import { entityId } from '@/lib/schemas/runs';
import { getComparison } from '@/lib/server/queries';

export const metadata: Metadata = { title: 'So sánh Run' };

type Query = Record<string, string | string[] | undefined>;

export default async function ComparePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const user = await requireUser();
  const taskId = entityId.safeParse((await params).id);
  if (!taskId.success) notFound();

  const query = await searchParams;
  const raw = Array.isArray(query.run) ? query.run : query.run ? [query.run] : [];
  const runIds = [...new Set(raw.filter((id) => entityId.safeParse(id).success))].slice(0, MAX_COMPARE_RUNS);

  const comparison = await getComparison(taskId.data, runIds, user);
  if (!comparison) notFound();

  const params2 = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params2.append(key, item);
  }

  return (
    <div className="space-y-6">
      <nav aria-label="Đường dẫn" className="text-sm text-muted-foreground">
        <Link href="/tasks" className="underline-offset-4 hover:underline">Bài thí nghiệm</Link>
        {' / '}
        <Link href={`/tasks/${comparison.task.id}`} className="underline-offset-4 hover:underline">{comparison.task.title}</Link>
      </nav>
      <header className="space-y-2">
        <ModeBadge mode={comparison.task.mode} />
        <h1 className="text-2xl font-bold">So sánh</h1>
        <p className="text-sm text-muted-foreground">Chọn từ 2 đến {MAX_COMPARE_RUNS} Run cùng bài. Nhóm khác hiện dưới tên ẩn danh.</p>
      </header>
      <CompareView
        taskId={comparison.task.id} mode={comparison.task.mode} yUnit={comparison.yUnit}
        available={comparison.available} runs={comparison.runs} initialQuery={params2.toString()}
      />
    </div>
  );
}
