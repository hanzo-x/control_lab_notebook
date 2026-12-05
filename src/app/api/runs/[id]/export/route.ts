import { toCsv } from '@/lib/csv/write';
import { getSessionUser } from '@/lib/dal';
import { entityId } from '@/lib/schemas/runs';
import { csvOptions, csvResponse, jsonError } from '@/lib/server/csv-response';
import { getRunDetail } from '@/lib/server/queries';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return jsonError('Bạn cần đăng nhập để tải dữ liệu.', 401);

  const id = entityId.safeParse((await params).id);
  if (!id.success) return jsonError('Mã Run không hợp lệ.', 400);

  const run = await getRunDetail(id.data, user);
  if (!run) return jsonError('Không tìm thấy Run.', 404);

  const { series } = run;
  const signals = (['ref', 'y', 'u', 'e'] as const).filter((key) => series[key]);
  const rows = series.t.map((t, i) => [t, ...signals.map((key) => series[key]?.[i] ?? null)]);
  return csvResponse(toCsv(['t', ...signals], rows, csvOptions(request)), `${run.taskTitle}-${run.label}`);
}
