'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';

import { ModeBadge } from '@/components/app/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { filterTasks, type ModeFilter } from '@/lib/domain/search';
import type { TaskListItem } from '@/lib/server/queries';

export function TaskList({ tasks }: { tasks: TaskListItem[] }) {
  const ids = { query: useId(), mode: useId() };
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<ModeFilter>('ALL');
  const shown = useMemo(() => filterTasks(tasks, query, mode), [tasks, query, mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <Label htmlFor={ids.query}>Tìm bài</Label>
          <Input id={ids.query} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên hoặc mô tả" className="w-64" />
        </div>
        <div className="space-y-1">
          <Label htmlFor={ids.mode}>Chế độ</Label>
          <NativeSelect id={ids.mode} value={mode} onChange={(event) => setMode(event.target.value as ModeFilter)}>
            <option value="ALL">Tất cả</option>
            <option value="STEP">STEP · Đáp ứng bước</option>
            <option value="TRACKING">TRACKING · Bám quỹ đạo</option>
          </NativeSelect>
        </div>
        <p role="status" aria-live="polite" className="pb-2 text-sm text-muted-foreground">
          Hiện <span className="num">{shown.length}</span> trên <span className="num">{tasks.length}</span> bài
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">Không có bài nào khớp. Hãy đổi từ khóa hoặc chọn “Tất cả”.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.map((task) => (
            <li key={task.id}>
              <Card className="relative h-full transition-colors focus-within:border-primary hover:border-primary">
                <CardHeader>
                  <ModeBadge mode={task.mode} />
                  <CardTitle>
                    <Link href={`/tasks/${task.id}`} className="rounded-sm after:absolute after:inset-0">{task.title}</Link>
                  </CardTitle>
                  {task.description && <CardDescription className="line-clamp-2">{task.description}</CardDescription>}
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <span className="num">{task.runCount}</span> Run · <span className="num">{task.groupCount}</span> nhóm đã nộp
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
