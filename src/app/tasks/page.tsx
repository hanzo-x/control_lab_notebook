import type { Metadata } from 'next';
import Link from 'next/link';

import { DashboardPanel } from '@/components/app/DashboardPanel';
import { EmptyState } from '@/components/app/EmptyState';
import { TaskList } from '@/components/app/TaskList';
import { buttonVariants } from '@/components/ui/button';
import { requireUser } from '@/lib/dal';
import { getDashboard, listTasks } from '@/lib/server/queries';

export const metadata: Metadata = { title: 'Bài thí nghiệm' };

export default async function TasksPage() {
  const user = await requireUser();
  const [tasks, dashboard] = await Promise.all([listTasks(), getDashboard(user)]);
  const instructor = user.role === 'INSTRUCTOR';
  const create = <Link href="/tasks/new" className={buttonVariants()}>Tạo bài thí nghiệm</Link>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Bài thí nghiệm</h1>
        {instructor && tasks.length > 0 && create}
      </div>
      {!instructor && (
        <p className="text-sm text-muted-foreground">
          Một Run là một lần chạy thí nghiệm. Muốn nộp Run, bạn cần thuộc một nhóm.{' '}
          <Link href="/groups" className="font-medium text-primary underline underline-offset-4">Quản lý nhóm</Link>
        </p>
      )}
      <DashboardPanel data={dashboard} />
      {tasks.length === 0 ? (
        <EmptyState
          image="empty-no-labs" title="Chưa có bài thí nghiệm"
          action={instructor ? create : undefined}
        >
          <p>Khi có bài, bạn sẽ thấy bài ở đây.</p>
        </EmptyState>
      ) : (
        <TaskList tasks={tasks} />
      )}
    </div>
  );
}
