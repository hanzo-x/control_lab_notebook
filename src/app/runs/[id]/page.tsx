import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { deleteCommentAction, deleteRunAction } from '@/app/actions/runs';
import { CommentForm } from '@/components/app/CommentForm';
import { DeleteButton } from '@/components/app/DeleteButton';
import { EditRunDialog } from '@/components/app/EditDialogs';
import { EmptyState } from '@/components/app/EmptyState';
import { MetricsList } from '@/components/app/MetricsList';
import { ModelAnalysis } from '@/components/app/ModelAnalysis';
import { ReviewControls } from '@/components/app/ReviewControls';
import { RunViewer } from '@/components/app/RunViewer';
import { ModeBadge, StatusBadge } from '@/components/app/StatusBadge';
import { QualityReportView } from '@/components/lab/QualityReportView';
import { formatVi } from '@/components/scope/format';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { requireUser } from '@/lib/dal';
import { buildAnnotations, buildPanels } from '@/lib/domain/annotate';
import { formatDateTime } from '@/lib/domain/labels';
import { analyzeStepRun } from '@/lib/domain/model';
import { OUTLIER_NOTE } from '@/lib/domain/status';
import { entityId } from '@/lib/schemas/runs';
import { getRunDetail } from '@/lib/server/queries';

export const metadata: Metadata = { title: 'Chi tiết Run' };

type Query = Record<string, string | string[] | undefined>;

function toQueryString(query: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, item);
  }
  return params.toString();
}

export default async function RunPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const user = await requireUser();
  const id = entityId.safeParse((await params).id);
  if (!id.success) notFound();
  const run = await getRunDetail(id.data, user);
  if (!run) notFound();

  const query = toQueryString(await searchParams);
  const panels = buildPanels(run.mode, run.series, run.yUnit);
  const annotations = buildAnnotations(run.mode, run.step, run.tracking, run.series);
  const analysis = run.mode === 'STEP' && run.step ? analyzeStepRun(run.series, run.step) : null;
  const decimated = run.fullLength > run.series.t.length;

  async function deleteRun() {
    'use server';
    return deleteRunAction({ runId: run!.id });
  }

  async function deleteComment(commentId: string) {
    'use server';
    return deleteCommentAction({ commentId });
  }

  return (
    <div className="space-y-8">
      <nav aria-label="Đường dẫn" className="text-sm text-muted-foreground">
        <Link href="/tasks" className="underline-offset-4 hover:underline">Bài thí nghiệm</Link>
        {' / '}
        <Link href={`/tasks/${run.taskId}`} className="underline-offset-4 hover:underline">{run.taskTitle}</Link>
      </nav>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ModeBadge mode={run.mode} />
          <StatusBadge status={run.status} />
          {run.groupOutlier && (
            <Badge variant="warning"><span aria-hidden="true">⚠</span>Nghi ngờ</Badge>
          )}
        </div>
        <h1 className="text-2xl font-bold">{run.label}</h1>
        <p className="text-sm text-muted-foreground">
          {run.groupName}
          {run.authorName && <> · Nộp bởi {run.authorName}</>}
          {' · '}{formatDateTime(run.createdAt)}
          {' · '}<span className="num">{run.fullLength}</span> mẫu, đồ thị hiển thị <span className="num">{run.series.t.length}</span> điểm
        </p>
        {run.tags.length > 0 && (
          <p className="flex flex-wrap gap-1">{run.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}</p>
        )}
        {run.groupOutlier && (
          <p role="note" className="rounded-md border border-warning-foreground/40 bg-warning p-3 text-sm text-warning-foreground">
            {OUTLIER_NOTE}{run.groupScore !== null && <> Điểm lệch của nhóm: <span className="num">{formatVi(run.groupScore, 2)}</span>.</>}
          </p>
        )}
        {run.reviewNote && (
          <p className="rounded-md border bg-muted p-3 text-sm"><strong>Ghi chú của giảng viên:</strong> {run.reviewNote}</p>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a href={`/api/runs/${run.id}/export`} download className={buttonVariants({ variant: 'outline', size: 'sm' })}>Xuất CSV</a>
          <a href={`/api/runs/${run.id}/export?format=excel`} download className={buttonVariants({ variant: 'outline', size: 'sm' })}>Xuất CSV cho Excel tiếng Việt</a>
          <Link href={`/runs/${run.id}/report`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Báo cáo để in</Link>
          {run.permissions.update && <EditRunDialog runId={run.id} label={run.label} tags={run.tags} />}
          {run.permissions.delete && (
            <DeleteButton
              label="Xóa Run" title={`Xóa “${run.label}”?`} redirectTo={`/tasks/${run.taskId}`}
              description="Run và các bình luận của nó sẽ bị xóa vĩnh viễn và không khôi phục được."
              onConfirm={deleteRun}
            />
          )}
        </div>
      </header>

      <section aria-labelledby="chart-heading" className="space-y-3">
        <h2 id="chart-heading" className="text-xl font-semibold">Đồ thị</h2>
        <RunViewer
          runs={[{ id: run.id, label: run.label, series: run.series }]} mode={run.mode}
          panels={panels} annotations={annotations} ariaLabel={`Đồ thị Run ${run.label}`}
          initialQuery={query} fileBase={`cln-run-${run.id}`} shareRunIds={[run.id]}
        />
      </section>

      <section aria-labelledby="metrics-heading" className="space-y-3">
        <h2 id="metrics-heading" className="text-xl font-semibold">Chỉ số của Run</h2>
        <MetricsList
          mode={run.mode} yUnit={run.yUnit} metrics={run.metrics} notes={run.notes}
          caption={`Chỉ số tính trên toàn bộ ${run.fullLength} mẫu, không phải trên số điểm đã giảm để vẽ.`}
        />
      </section>

      {run.mode === 'STEP' && (
        <section aria-labelledby="model-heading" className="space-y-3">
          <h2 id="model-heading" className="text-xl font-semibold">Mô hình bậc hai ước lượng</h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Hệ thống thử xem Run này giống một hệ bậc hai chuẩn đến mức nào, dựa vào độ vọt lố và thời gian tăng.
            Đây chỉ là ước lượng gần đúng: hệ thật có thể bậc cao hơn, có độ trễ hoặc phi tuyến.
            {decimated && ' Độ sai lệch được tính trên các điểm đã giảm để vẽ.'}
          </p>
          {analysis ? (
            <ModelAnalysis {...analysis} yLabel={run.yUnit ? `Đáp ứng (${run.yUnit})` : 'Đáp ứng'} />
          ) : (
            <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
              Chưa ước lượng được mô hình cho Run này. Cần có cột đáp ứng đo được, cột tín hiệu mong muốn có bước nhảy khác 0 và thời gian tăng đo được.
            </p>
          )}
        </section>
      )}

      {run.permissions.review && <ReviewControls runId={run.id} status={run.status} note={run.reviewNote} />}

      {run.quality && <QualityReportView report={run.quality} />}

      {run.revealed && (
        <section aria-labelledby="comments-heading" className="space-y-4">
          <h2 id="comments-heading" className="text-xl font-semibold">Bình luận</h2>
          {run.comments.length === 0 ? (
            <EmptyState image="empty-no-comments" size="sm" headingLevel={3} title="Chưa có bình luận">
              <p className="text-sm">Bạn có thể ghi lại nhận xét về lần chạy này.</p>
            </EmptyState>
          ) : (
            <ul className="space-y-3">
              {run.comments.map((comment) => (
                <li key={comment.id} className="rounded-lg border bg-card p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <strong>{comment.authorName}</strong>
                      {comment.authorRole === 'INSTRUCTOR' && <Badge>Giảng viên</Badge>}
                      <span className="text-muted-foreground">{formatDateTime(comment.createdAt)}</span>
                      {comment.tAnchor !== null && <Badge variant="outline">tại t = <span className="num">{formatVi(comment.tAnchor, 2)}</span> s</Badge>}
                    </p>
                    {comment.canDelete && (
                      <DeleteButton
                        label="Xóa bình luận" title="Xóa bình luận này?" redirectTo={`/runs/${run.id}`}
                        description="Bình luận sẽ bị xóa vĩnh viễn và không khôi phục được."
                        onConfirm={deleteComment.bind(null, comment.id)}
                      />
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-line">{comment.body}</p>
                </li>
              ))}
            </ul>
          )}
          {run.permissions.comment && <CommentForm runId={run.id} />}
        </section>
      )}
    </div>
  );
}
