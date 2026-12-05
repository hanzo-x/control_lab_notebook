import { toCsv } from '@/lib/csv/write';
import { getSessionUser } from '@/lib/dal';
import { metricDefs } from '@/lib/domain/metrics';
import { STATUS_LABEL } from '@/lib/domain/status';
import { entityId } from '@/lib/schemas/runs';
import { csvOptions, csvResponse, jsonError } from '@/lib/server/csv-response';
import { getTaskMetricsExport } from '@/lib/server/queries';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return jsonError('Bạn cần đăng nhập để tải dữ liệu.', 401);

  const id = entityId.safeParse((await params).id);
  if (!id.success) return jsonError('Mã bài không hợp lệ.', 400);

  const data = await getTaskMetricsExport(id.data, user);
  if (!data) return jsonError('Không tìm thấy bài.', 404);

  const defs = metricDefs(data.mode, data.yUnit).filter((def) => data.rows.some((row) => def.key in row.metrics));
  const columns = ['Nhóm', 'Run', 'Trạng thái', 'Nhóm lệch xa', ...defs.map((def) => (def.unit ? `${def.label} (${def.unit})` : def.label))];
  const rows = data.rows.map((row) => [
    row.group, row.run, STATUS_LABEL[row.status], row.groupOutlier ? 'Có' : 'Không',
    ...defs.map((def) => row.metrics[def.key] ?? null),
  ]);
  return csvResponse(toCsv(columns, rows, csvOptions(request)), `${data.title}-chi-so`);
}
