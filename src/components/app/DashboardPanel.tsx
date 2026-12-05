import Link from 'next/link';

import { StatusBadge } from '@/components/app/StatusBadge';
import { formatDateTime } from '@/lib/domain/labels';
import type { Dashboard } from '@/lib/server/queries';

export function DashboardPanel({ data }: { data: Dashboard }) {
  if (data.kind === 'student' && data.items.length === 0) return null;

  if (data.kind === 'instructor') {
    return (
      <section aria-labelledby="dashboard-heading" className="space-y-3 rounded-lg border bg-card p-4">
        <h2 id="dashboard-heading" className="font-semibold">Cần xem xét</h2>
        <p className="text-sm">
          <span className="num font-semibold">{data.pending}</span> Run đang chờ duyệt ·{' '}
          <span className="num font-semibold">{data.flagged}</span> Run đang bị đánh dấu Nghi ngờ
        </p>
        {data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Không có Run nào đang chờ duyệt.</p>
        ) : (
          <ul className="divide-y text-sm" aria-label="Các Run chờ duyệt lâu nhất">
            {data.items.map((run) => (
              <li key={run.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                <span>
                  <Link href={`/runs/${run.id}`} className="font-medium text-primary underline underline-offset-4">{run.label}</Link>
                  <span className="text-muted-foreground"> · {run.groupName} · {run.taskTitle}</span>
                </span>
                <span className="text-muted-foreground">{formatDateTime(run.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-3 rounded-lg border bg-card p-4">
      <h2 id="dashboard-heading" className="font-semibold">Run gần đây của bạn</h2>
      <ul className="divide-y text-sm" aria-label="Các Run bạn nộp gần nhất">
        {data.items.map((run) => (
          <li key={run.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
            <span>
              <Link href={`/runs/${run.id}`} className="font-medium text-primary underline underline-offset-4">{run.label}</Link>
              <span className="text-muted-foreground"> · {run.taskTitle}</span>
            </span>
            <span className="flex items-center gap-2">
              <StatusBadge status={run.status} />
              <span className="text-muted-foreground">{formatDateTime(run.createdAt)}</span>
            </span>
          </li>
        ))}
      </ul>
      {data.total > data.items.length && (
        <p className="text-sm text-muted-foreground">Bạn đã nộp tất cả <span className="num">{data.total}</span> Run. Đây là {data.items.length} Run mới nhất.</p>
      )}
    </section>
  );
}
