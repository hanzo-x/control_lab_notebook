import type { Metadata } from 'next';

import { NewTaskForm } from '@/components/app/NewTaskForm';
import { requireInstructor } from '@/lib/dal';

export const metadata: Metadata = { title: 'Tạo bài thí nghiệm' };

export default async function NewTaskPage() {
  await requireInstructor();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tạo bài thí nghiệm</h1>
      <NewTaskForm />
    </div>
  );
}
