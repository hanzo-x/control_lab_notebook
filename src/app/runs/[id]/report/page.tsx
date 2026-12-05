import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { MetricsList } from '@/components/app/MetricsList';
import { ModelAnalysis } from '@/components/app/ModelAnalysis';
import { PrintButton } from '@/components/app/PrintButton';
import { ReportChart } from '@/components/app/ReportChart';
import { ModeBadge, StatusBadge } from '@/components/app/StatusBadge';
import { EagerPlots } from '@/components/lab/EagerPlots';
import { formatVi } from '@/components/scope/format';
import { Badge } from '@/components/ui/badge';
import { requireUser } from '@/lib/dal';
import { formatDateTime } from '@/lib/domain/labels';
import { analyzeStepRun } from '@/lib/domain/model';
import { OUTLIER_NOTE } from '@/lib/domain/status';
import { entityId } from '@/lib/schemas/runs';
import { getRunDetail } from '@/lib/server/queries';

export const metadata: Metadata = { title: 'Báo cáo Run', robots: { index: false, follow: false } };

export default async function RunReportPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = entityId.safeParse((await params).id);
  if (!id.success) notFound();
  const run = await getRunDetail(id.data, user);
  if (!run) notFound();

  const analysis = run.mode === 'STEP' && run.step ? analyzeStepRun(run.series, run.step) : null;
  const yLabel = run.yUnit ? `Đáp ứng (${run.yUnit})` : 'Đáp ứng';

  return (
    <article className="mx-auto max-w-4xl space-y-6 print:max-w-none">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Link href={`/runs/${run.id}`} className="text-sm text-primary underline underline-offset-4">← Về trang Run</Link>
        <PrintButton />
        <p className="text-sm text-muted-foreground">Trong hộp thoại in, chọn “Lưu thành PDF” để có tệp.</p>
      </div>

      <header className="space-y-2 border-b pb-4">
        <p className="text-sm text-muted-foreground">Control Lab Notebook · Môn PHY10615 · Báo cáo Run</p>
        <h1 className="text-2xl font-bold">{run.label}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <ModeBadge mode={run.mode} />
          <StatusBadge status={run.status} />
          {run.groupOutlier && <Badge variant="warning"><span aria-hidden="true">⚠</span>Nghi ngờ</Badge>}
        </div>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div className="flex gap-2"><dt className="text-muted-foreground">Bài:</dt><dd>{run.taskTitle}</dd></div>
          <div className="flex gap-2"><dt className="text-muted-foreground">Nhóm:</dt><dd>{run.groupName}</dd></div>
          {run.authorName && <div className="flex gap-2"><dt className="text-muted-foreground">Người nộp:</dt><dd>{run.authorName}</dd></div>}
          <div className="flex gap-2"><dt className="text-muted-foreground">Ngày nộp:</dt><dd>{formatDateTime(run.createdAt)}</dd></div>
          <div className="flex gap-2"><dt className="text-muted-foreground">Số mẫu:</dt><dd className="num">{run.fullLength}</dd></div>
          {run.tags.length > 0 && <div className="flex gap-2"><dt className="text-muted-foreground">Thẻ:</dt><dd>{run.tags.join(', ')}</dd></div>}
        </dl>
        {run.groupOutlier && (
          <p className="rounded-md border border-warning-foreground/40 bg-warning p-3 text-sm text-warning-foreground print:bg-transparent">
            {OUTLIER_NOTE}{run.groupScore !== null && <> Điểm lệch của nhóm: <span className="num">{formatVi(run.groupScore, 2)}</span>.</>}
          </p>
        )}
        {run.reviewNote && <p className="rounded-md border p-3 text-sm"><strong>Ghi chú của giảng viên:</strong> {run.reviewNote}</p>}
      </header>

      <section aria-labelledby="report-chart" className="space-y-3 break-inside-avoid">
        <h2 id="report-chart" className="text-xl font-semibold">Đồ thị</h2>
        <EagerPlots><ReportChart series={run.series} yLabel={yLabel} /></EagerPlots>
      </section>

      <section aria-labelledby="report-metrics" className="space-y-3 break-inside-avoid">
        <h2 id="report-metrics" className="text-xl font-semibold">Chỉ số</h2>
        <MetricsList
          mode={run.mode} yUnit={run.yUnit} metrics={run.metrics} notes={run.notes}
          caption={`Chỉ số tính trên toàn bộ ${run.fullLength} mẫu.`}
        />
      </section>

      {analysis && (
        <section aria-labelledby="report-model" className="space-y-3">
          <h2 id="report-model" className="text-xl font-semibold">Mô hình bậc hai ước lượng</h2>
          <p className="text-sm text-muted-foreground">Ước lượng gần đúng từ vọt lố và thời gian tăng; hệ thật có thể khác.</p>
          <EagerPlots><ModelAnalysis {...analysis} yLabel={yLabel} /></EagerPlots>
        </section>
      )}

      {run.revealed && run.comments.length > 0 && (
        <section aria-labelledby="report-comments" className="space-y-3 break-inside-avoid">
          <h2 id="report-comments" className="text-xl font-semibold">Bình luận</h2>
          <ul className="space-y-2">
            {run.comments.map((comment) => (
              <li key={comment.id} className="rounded-lg border p-3 text-sm">
                <p className="font-medium">
                  {comment.authorName}
                  <span className="font-normal text-muted-foreground"> · {formatDateTime(comment.createdAt)}</span>
                  {comment.tAnchor !== null && <span className="font-normal text-muted-foreground"> · tại t = <span className="num">{formatVi(comment.tAnchor, 2)}</span> s</span>}
                </p>
                <p className="mt-1 whitespace-pre-line">{comment.body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="border-t pt-3 text-xs text-muted-foreground">
        Báo cáo tạo từ Control Lab Notebook. Chỉ số do máy chủ tính trên toàn bộ <span className="num">{run.fullLength}</span> mẫu.
      </footer>
    </article>
  );
}
