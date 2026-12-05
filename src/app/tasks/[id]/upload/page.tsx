import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { UploadFlow } from '@/components/app/UploadFlow';
import { requireUser } from '@/lib/dal';
import { entityId } from '@/lib/schemas/runs';
import { getTaskOverview } from '@/lib/server/queries';

export const metadata: Metadata = { title: 'Nộp Run' };

export default async function UploadPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const parsed = entityId.safeParse((await params).id);
  if (!parsed.success) notFound();
  const overview = await getTaskOverview(parsed.data, user);
  if (!overview) notFound();

  const { task, myGroups } = overview;
  if (user.role === 'INSTRUCTOR') redirect(`/tasks/${task.id}`);
  if (myGroups.length === 0) redirect('/groups');
  if (!task.schema) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Nộp Run</h1>
        <p role="alert">Bài này chưa có định nghĩa cột hợp lệ nên chưa nhận Run. Hãy báo giảng viên phụ trách.</p>
        <Link href={`/tasks/${task.id}`} className="underline">Quay lại bài</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm"><Link href={`/tasks/${task.id}`} className="underline">← {task.title}</Link></p>
        <h1 className="text-2xl font-bold">Nộp Run</h1>
        <p className="max-w-3xl text-muted-foreground">
          Chọn tệp CSV xuất từ MATLAB, Simulink hoặc STM32. Hệ thống sẽ kiểm tra dữ liệu, cho bạn xác nhận cột và đơn vị thời gian, rồi hiện đồ thị và chỉ số để bạn xem trước khi nộp.
        </p>
      </header>
      <UploadFlow task={{ id: task.id, title: task.title, mode: task.mode, schema: task.schema }} groups={myGroups} />
    </div>
  );
}
