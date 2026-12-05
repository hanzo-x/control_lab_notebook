import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { deleteTaskAction } from '@/app/actions/tasks';
import { ClassScatter } from '@/components/app/ClassScatter';
import { DeleteButton } from '@/components/app/DeleteButton';
import { EditTaskDialog } from '@/components/app/EditDialogs';
import { EmptyState } from '@/components/app/EmptyState';
import { ModeBadge, StatusBadge } from '@/components/app/StatusBadge';
import { TaskRunsTable } from '@/components/app/TaskRunsTable';
import { formatVi } from '@/components/scope/format';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { requireUser } from '@/lib/dal';
import { ROLE_LABEL } from '@/lib/domain/labels';
import { metricDefs } from '@/lib/domain/metrics';
import { OUTLIER_NOTE } from '@/lib/domain/status';
import { paretoFront } from '@/lib/metrics/ranking';
import { entityId } from '@/lib/schemas/runs';
import { getTaskOverview } from '@/lib/server/queries';

export const metadata: Metadata = { title: 'Chi tiết bài' };

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const parsed = entityId.safeParse((await params).id);
  if (!parsed.success) notFound();
  const overview = await getTaskOverview(parsed.data, user);
  if (!overview) notFound();

  const { task, primary, secondary, groups, enoughData, runs, myGroups } = overview;
  const instructor = user.role === 'INSTRUCTOR';
  const yUnit = task.schema?.columns.find((c) => c.role === 'y')?.unit;
  const def = metricDefs(task.mode, yUnit).find((d) => d.key === primary.key);
  const digits = def?.digits ?? 3;
  const unit = def?.unit ?? primary.unit;
  const required = task.schema?.columns.filter((c) => c.required) ?? [];
  const optional = task.schema?.columns.filter((c) => !c.required) ?? [];

  const usable = runs.filter((run) => run.status !== 'FLAGGED' && run.primary !== null && run.secondary !== null);
  const front = new Set(paretoFront(usable.map((run) => ({ id: run.id, x: run.primary as number, y: run.secondary as number }))));
  const scatterPoints = usable.map((run) => ({
    id: run.id, label: `${run.label} (${run.groupName})`, x: run.primary as number, y: run.secondary as number, pareto: front.has(run.id),
  }));
  const axis = (metric: { label: string; unit?: string }) => (metric.unit ? `${metric.label} (${metric.unit})` : metric.label);
  const allSame = scatterPoints.length > 1 && scatterPoints.every((point) => point.x === scatterPoints[0].x && point.y === scatterPoints[0].y);

  async function deleteTask() {
    'use server';
    return deleteTaskAction({ taskId: task.id });
  }

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ModeBadge mode={task.mode} />
        </div>
        <h1 className="text-2xl font-bold">{task.title}</h1>
        {task.description && <p className="max-w-3xl whitespace-pre-line text-muted-foreground">{task.description}</p>}
        {task.schema && (
          <p className="text-sm text-muted-foreground">
            Cột bắt buộc: {required.map((c) => ROLE_LABEL[c.role]).join(', ') || 'không có'}.
            {optional.length > 0 && <> Cột tùy chọn: {optional.map((c) => ROLE_LABEL[c.role]).join(', ')}.</>}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {!instructor && (myGroups.length > 0 ? (
            <Link href={`/tasks/${task.id}/upload`} className={buttonVariants()}>Nộp Run</Link>
          ) : (
            <Link href="/groups" className={buttonVariants({ variant: 'secondary' })}>Vào nhóm để nộp Run</Link>
          ))}
          <a href={`/api/tasks/${task.id}/export`} className={buttonVariants({ variant: 'outline' })} download>Xuất CSV chỉ số</a>
          {instructor && <EditTaskDialog taskId={task.id} title={task.title} description={task.description} />}
          {instructor && (
            <DeleteButton
              label="Xóa bài" title={`Xóa bài “${task.title}”?`} redirectTo="/tasks"
              description="Mọi Run và bình luận của bài này sẽ bị xóa vĩnh viễn và không khôi phục được."
              onConfirm={deleteTask}
            />
          )}
        </div>
      </header>

      <section aria-labelledby="groups-heading" className="space-y-3">
        <h2 id="groups-heading" className="text-xl font-semibold">Các nhóm đã nộp</h2>
        {groups.length === 0 ? (
          <EmptyState image="empty-no-runs" title="Chưa có Run nào trong bài">
            <p>Nộp tệp CSV của lần chạy đầu tiên để xem đồ thị và chỉ số.</p>
          </EmptyState>
        ) : (
          <>
            <Table>
              <TableCaption>
                Mỗi nhóm đóng góp một giá trị: trung bình {primary.label} của các Run của nhóm (không tính Run bị đánh dấu Nghi ngờ).
                Nhóm khác hiện dưới tên ẩn danh.
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Nhóm</TableHead>
                  <TableHead scope="col" className="text-end">Số Run</TableHead>
                  <TableHead scope="col" className="text-end">{primary.label}{unit ? ` (${unit})` : ''}</TableHead>
                  <TableHead scope="col" className="text-end">Điểm lệch</TableHead>
                  <TableHead scope="col">Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map((group) => (
                  <TableRow key={group.key} data-testid="group-row" className={group.outlier ? 'bg-warning/60' : undefined}>
                    <TableCell className="font-medium">{group.name}{group.own && <span className="font-normal text-muted-foreground"> (nhóm của bạn)</span>}</TableCell>
                    <TableCell className="num text-end">{group.runs}</TableCell>
                    <TableCell className="num text-end">{group.value === null ? <span className="text-muted-foreground">Chưa tính được</span> : formatVi(group.value, digits)}</TableCell>
                    <TableCell className="num text-end">{group.score === null ? '—' : formatVi(group.score, 2)}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={group.status} />
                        {group.outlier && (
                          <Badge variant="warning" tabIndex={0} aria-label={`Nghi ngờ: ${OUTLIER_NOTE}`} title={OUTLIER_NOTE}>
                            <span aria-hidden="true">⚠</span>Nghi ngờ
                          </Badge>
                        )}
                      </div>
                      {group.outlier && <p className="mt-1 text-sm text-warning-foreground">{OUTLIER_NOTE}</p>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {!enoughData && (
              <p className="text-sm text-muted-foreground">Cần ít nhất 5 nhóm có kết quả thì hệ thống mới đánh dấu được nhóm lệch xa so với cả lớp.</p>
            )}
            {instructor && enoughData && !groups.some((group) => group.outlier) && (
              <EmptyState image="empty-no-flagged" size="sm" headingLevel={3} title="Hệ thống chưa thấy nhóm nào lệch bất thường">
                <p>Không nhóm nào lệch xa giá trị trung vị của lớp. Run bị đánh dấu Nghi ngờ bằng tay (cờ đỏ) vẫn hiện ở cột Trạng thái.</p>
              </EmptyState>
            )}
          </>
        )}
      </section>

      {scatterPoints.length >= 2 && (
        <div className="space-y-3">
          <p className="max-w-3xl text-sm text-muted-foreground">
            Mỗi chấm là một Run. Trục ngang là {axis({ label: primary.label, unit })}, trục dọc là {axis(secondary)}; càng gần góc dưới bên trái càng tốt.
            Chấm hình thoi nằm trên front Pareto: không Run nào khác tốt hơn nó ở cả hai chỉ số cùng lúc.
            Run mang cờ đỏ Nghi ngờ không được vẽ. Nhóm có dấu ⚠ vàng (do hệ thống gợi ý) vẫn được vẽ để bạn thấy nó lệch ở đâu.
            Bấm vào một chấm để mở Run đó. Chấm nằm sát nhau thì chỉ hiện một nhãn; xem đủ tên trong “Xem bảng dữ liệu” bên dưới.
            {allSame && ' Mọi Run đang cho cùng một kết quả nên bạn chỉ thấy một chấm.'}
          </p>
          <ClassScatter points={scatterPoints} xLabel={axis({ label: primary.label, unit })} yLabel={axis(secondary)} title="Toàn lớp trên một đồ thị" />
        </div>
      )}

      {runs.length > 0 && (
        <section aria-labelledby="runs-heading" className="space-y-3">
          <h2 id="runs-heading" className="text-xl font-semibold">Các Run</h2>
          <TaskRunsTable taskId={task.id} runs={runs} primary={{ label: primary.label, unit, digits }} />
        </section>
      )}
    </div>
  );
}
