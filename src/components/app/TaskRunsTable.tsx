'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { StatusBadge } from '@/components/app/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime } from '@/lib/domain/labels';
import { OUTLIER_NOTE } from '@/lib/domain/status';
import { MAX_COMPARE_RUNS } from '@/lib/limits';
import type { RunListItem } from '@/lib/server/queries';
import { formatVi } from '@/components/scope/format';
import { cn } from '@/lib/utils';

interface Props {
  taskId: string;
  runs: RunListItem[];
  primary: { label: string; unit?: string; digits: number };
}

export function TaskRunsTable({ taskId, runs, primary }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const href = useMemo(() => {
    const params = new URLSearchParams();
    for (const id of selected) params.append('run', id);
    return `/tasks/${taskId}/compare?${params.toString()}`;
  }, [selected, taskId]);
  const ready = selected.length >= 2;

  function toggle(id: string, on: boolean) {
    setSelected((current) => on ? [...current, id].slice(-MAX_COMPARE_RUNS) : current.filter((x) => x !== id));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {selected.length === 0 && `Chọn từ 2 đến ${MAX_COMPARE_RUNS} Run cùng bài để so sánh.`}
          {selected.length === 1 && 'Chọn thêm ít nhất một Run nữa.'}
          {selected.length >= 2 && `Đã chọn ${selected.length} Run.`}
        </p>
        <Link
          href={ready ? href : '#'} aria-disabled={!ready} tabIndex={ready ? undefined : -1}
          onClick={(event) => { if (!ready) event.preventDefault(); }}
          className={cn(buttonVariants({ size: 'sm' }), !ready && 'pointer-events-none opacity-50')}
        >
          So sánh Run
        </Link>
      </div>
      <Table>
        <TableCaption>Tất cả Run của bài. Nhóm khác hiện dưới tên ẩn danh.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col"><span className="sr-only">Chọn</span></TableHead>
            <TableHead scope="col">Run</TableHead>
            <TableHead scope="col">Nhóm</TableHead>
            <TableHead scope="col" className="text-end">{primary.label}{primary.unit ? ` (${primary.unit})` : ''}</TableHead>
            <TableHead scope="col">Trạng thái</TableHead>
            <TableHead scope="col">Nộp lúc</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {runs.map((run) => (
            <TableRow key={run.id} data-testid="run-row">
              <TableCell>
                <Checkbox
                  aria-label={`Chọn ${run.label} để so sánh`}
                  checked={selected.includes(run.id)}
                  onCheckedChange={(value) => toggle(run.id, value === true)}
                />
              </TableCell>
              <TableCell>
                <Link href={`/runs/${run.id}`} className="font-medium text-primary underline-offset-4 hover:underline">{run.label}</Link>
                {run.tags.length > 0 && (
                  <span className="ms-2 inline-flex flex-wrap gap-1">
                    {run.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
                  </span>
                )}
              </TableCell>
              <TableCell>{run.groupName}{run.own && <span className="text-muted-foreground"> (nhóm của bạn)</span>}</TableCell>
              <TableCell className="num text-end">
                {run.primary === null ? <span className="text-muted-foreground">Chưa tính được</span> : formatVi(run.primary, primary.digits)}
                {run.groupOutlier && (
                  <Badge variant="warning" className="ms-2" title={OUTLIER_NOTE}>
                    <span aria-hidden="true">⚠</span>Nghi ngờ
                    <span className="sr-only">: {OUTLIER_NOTE}</span>
                  </Badge>
                )}
              </TableCell>
              <TableCell><StatusBadge status={run.status} /></TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(run.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
