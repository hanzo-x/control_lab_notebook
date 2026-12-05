'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, useTransition, type FormEvent } from 'react';

import { createTaskAction } from '@/app/actions/tasks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import type { AnalysisMode, ColumnRole, ColumnRoleKey } from '@/lib/types';

type Need = 'none' | 'optional' | 'required';

const OPTIONAL_ROLES: { role: Exclude<ColumnRoleKey, 'time'>; label: string; help: string }[] = [
  { role: 'ref', label: 'Tín hiệu mong muốn (tham chiếu)', help: 'Giá trị đích: bước 1 rad, hoặc quỹ đạo cần bám.' },
  { role: 'y', label: 'Tín hiệu đo', help: 'Đáp ứng đo được của hệ.' },
  { role: 'u', label: 'Tín hiệu điều khiển', help: 'Lệnh điều khiển; cần cho chỉ số chattering và phổ.' },
  { role: 'e', label: 'Sai số', help: 'Nếu có sẵn cột sai số thì hệ thống dùng luôn, không cần tham chiếu và tín hiệu đo.' },
];

const DEFAULT_NEED: Record<Exclude<ColumnRoleKey, 'time'>, Need> = { ref: 'required', y: 'required', u: 'optional', e: 'none' };

export function NewTaskForm() {
  const router = useRouter();
  const ids = { title: useId(), description: useId(), mode: useId(), unit: useId(), min: useId(), max: useId(), error: useId() };
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [mode, setMode] = useState<AnalysisMode>('STEP');
  const [need, setNeed] = useState(DEFAULT_NEED);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const number = (name: string) => (text(name) === '' ? undefined : Number(text(name).replace(',', '.')));
    const unit = text('unit') || undefined;
    const min = number('min');
    const max = number('max');

    const columns: ColumnRole[] = [{ role: 'time', required: true, unit: 's' }];
    for (const { role } of OPTIONAL_ROLES) {
      if (need[role] === 'none') continue;
      const column: ColumnRole = { role, required: need[role] === 'required' };
      if (role === 'y' || role === 'ref' || role === 'e') if (unit) column.unit = unit;
      if (role === 'y') {
        if (min !== undefined) column.min = min;
        if (max !== undefined) column.max = max;
      }
      columns.push(column);
    }

    setError('');
    setFieldErrors({});
    start(async () => {
      const result = await createTaskAction({
        title: text('title'), description: text('description') || undefined, mode, schema: { mode, columns },
      });
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      router.push(`/tasks/${result.data.id}`);
      router.refresh();
    });
  }

  const fe = (name: string) => fieldErrors[name]?.[0];
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-6">
      <div className="space-y-2">
        <Label htmlFor={ids.title}>Tên bài</Label>
        <Input id={ids.title} name="title" required minLength={3} maxLength={120} aria-invalid={!!fe('title')} />
        {fe('title') && <p className="text-sm text-destructive">{fe('title')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor={ids.description}>Mô tả (không bắt buộc)</Label>
        <Textarea id={ids.description} name="description" maxLength={2000} rows={3} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={ids.mode}>Kiểu phân tích</Label>
        <NativeSelect id={ids.mode} value={mode} onChange={(e) => setMode(e.target.value as AnalysisMode)}>
          <option value="STEP">STEP · Đáp ứng bước</option>
          <option value="TRACKING">TRACKING · Bám quỹ đạo</option>
        </NativeSelect>
        <p className="text-sm text-muted-foreground">
          {mode === 'STEP'
            ? 'Chỉ số: vọt lố, thời gian tăng, thời gian xác lập, sai số xác lập. Chỉ số chính để so sánh nhóm là vọt lố.'
            : 'Chỉ số: RMSE, sai số lớn nhất, thời gian hội tụ. Chỉ số chính để so sánh nhóm là RMSE.'}
        </p>
      </div>
      <fieldset className="space-y-4 rounded-lg border p-4">
        <legend className="px-1 font-semibold">Các cột trong tệp CSV</legend>
        <p className="text-sm text-muted-foreground">Cột thời gian luôn bắt buộc. Với mỗi tín hiệu còn lại, chọn bắt buộc, tùy chọn hoặc không dùng.</p>
        {OPTIONAL_ROLES.map(({ role, label, help }) => (
          <div key={role} className="grid gap-1 sm:grid-cols-[1fr_12rem] sm:items-center sm:gap-4">
            <div>
              <Label htmlFor={`need-${role}`}>{label}</Label>
              <p className="text-sm text-muted-foreground">{help}</p>
            </div>
            <NativeSelect id={`need-${role}`} value={need[role]} onChange={(e) => setNeed({ ...need, [role]: e.target.value as Need })}>
              <option value="required">Bắt buộc</option>
              <option value="optional">Tùy chọn</option>
              <option value="none">Không dùng</option>
            </NativeSelect>
          </div>
        ))}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor={ids.unit}>Đơn vị của tín hiệu đo</Label>
            <Input id={ids.unit} name="unit" placeholder="rad" maxLength={64} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={ids.min}>Giá trị nhỏ nhất cho phép</Label>
            <Input id={ids.min} name="min" inputMode="decimal" placeholder="Không giới hạn" />
          </div>
          <div className="space-y-2">
            <Label htmlFor={ids.max}>Giá trị lớn nhất cho phép</Label>
            <Input id={ids.max} name="max" inputMode="decimal" placeholder="Không giới hạn" />
          </div>
        </div>
        {fe('schema') && <p className="text-sm text-destructive">{fe('schema')}</p>}
      </fieldset>
      <p id={ids.error} role="alert" className="min-h-5 text-sm font-medium text-destructive">{error}</p>
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>{pending ? 'Đang tạo…' : 'Tạo bài thí nghiệm'}</Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>Hủy</Button>
      </div>
    </form>
  );
}
