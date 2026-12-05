'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';

import { previewRunAction, submitRunAction } from '@/app/actions/runs';
import { MetricsList } from '@/components/app/MetricsList';
import { RunViewer } from '@/components/app/RunViewer';
import { ColumnMappingForm, QualityReportView, UploadDropzone } from '@/components/lab';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { buildAnnotations, buildPanels } from '@/lib/domain/annotate';
import { MAX_CSV_BYTES, MAX_TAG_LENGTH, MAX_TAGS } from '@/lib/limits';
import type { PreviewData } from '@/lib/upload-types';
import type { AnalysisMode, ColumnMapping, TaskSchema } from '@/lib/types';

interface Props {
  task: { id: string; title: string; mode: AnalysisMode; schema: TaskSchema };
  groups: { id: string; name: string }[];
}

type Busy = 'preview' | 'submit' | null;

const STEPS = ['Chọn tệp', 'Kiểm tra dữ liệu', 'Ghép cột', 'Xem trước và nộp'] as const;

function parseTags(text: string): string[] {
  const seen = new Set<string>();
  for (const part of text.split(/[,;\n]/)) {
    const tag = part.trim().toLowerCase();
    if (tag) seen.add(tag);
  }
  return [...seen];
}

function defaultLabel(fileName: string): string {
  return fileName.replace(/\.csv$/i, '').trim().slice(0, 80);
}

export function UploadFlow({ task, groups }: Props) {
  const router = useRouter();
  const ids = { group: useId(), label: useId(), tags: useId(), tagsHelp: useId(), labelError: useId(), tagsError: useId() };
  const request = useRef(0);

  const [groupId, setGroupId] = useState(groups[0]?.id ?? '');
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [confirmed, setConfirmed] = useState<{ mapping: ColumnMapping; timeScale: number } | null>(null);
  const [label, setLabel] = useState('');
  const [tagText, setTagText] = useState('');
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [done, setDone] = useState('');

  const yUnit = task.schema.columns.find((column) => column.role === 'y')?.unit;
  const result = preview?.preview ?? null;
  const ready = confirmed !== null && result !== null;
  const step = !file ? 0 : !preview ? 1 : !ready ? 2 : 3;

  async function runPreview(text: string, options?: { mapping: ColumnMapping; timeScale: number }): Promise<PreviewData | null> {
    const mine = ++request.current;
    setBusy('preview');
    setError('');
    try {
      const response = await previewRunAction({
        taskId: task.id, groupId, text,
        ...(options ? { mapping: options.mapping, timeScale: options.timeScale } : {}),
      });
      if (mine !== request.current) return null;
      if (!response.ok) {
        setError(response.error);
        return null;
      }
      return response.data;
    } catch {
      if (mine === request.current) setError('Không kết nối được máy chủ. Bạn hãy kiểm tra mạng rồi thử lại.');
      return null;
    } finally {
      if (mine === request.current) setBusy(null);
    }
  }

  async function onFileText(text: string, fileName: string) {
    setFile({ name: fileName, text });
    setPreview(null);
    setConfirmed(null);
    setFieldErrors({});
    setDone('');
    setLabel(defaultLabel(fileName));
    const data = await runPreview(text);
    if (data) setPreview(data);
  }

  async function onConfirmMapping(mapping: ColumnMapping, timeScale: number) {
    if (!file) return;
    const data = await runPreview(file.text, { mapping, timeScale });
    if (!data) return;
    setPreview(data);
    setConfirmed(data.preview ? { mapping, timeScale } : null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !confirmed || done) return;
    setBusy('submit');
    setError('');
    setFieldErrors({});
    try {
      const response = await submitRunAction({
        taskId: task.id, groupId, text: file.text,
        mapping: confirmed.mapping, timeScale: confirmed.timeScale,
        label: label.trim(), tags: parseTags(tagText), fileName: file.name,
      });
      if (!response.ok) {
        setError(response.error);
        setFieldErrors(response.fieldErrors ?? {});
        return;
      }
      setDone('Đã nộp Run. Bạn có thể xem kết quả tính chỉ số.');
      router.push(`/runs/${response.data.id}`);
    } catch {
      setError('Chưa nộp được Run. Bạn hãy thử nộp lại.');
    } finally {
      setBusy(null);
    }
  }

  const viewerRuns = useMemo(
    () => (result ? [{ id: 'preview', label: label.trim() || 'Run mới', series: result.series }] : []),
    [result, label],
  );
  const panels = useMemo(() => (result ? buildPanels(task.mode, result.series, yUnit) : []), [result, task.mode, yUnit]);
  const annotations = useMemo(
    () => (result ? buildAnnotations(task.mode, result.step, result.tracking, result.series) : []),
    [result, task.mode],
  );

  const labelError = fieldErrors.label?.[0];
  const tagsError = fieldErrors.tags?.[0];
  const multipleGroups = groups.length > 1;
  const groupName = groups.find((group) => group.id === groupId)?.name ?? '';
  const tooMany = parseTags(tagText).length > MAX_TAGS;

  return (
    <div className="space-y-8">
      <ol aria-label="Các bước nộp Run" className="flex flex-wrap gap-2 text-sm">
        {STEPS.map((name, index) => (
          <li
            key={name}
            aria-current={index === step ? 'step' : undefined}
            className={
              'rounded-full border px-3 py-1 ' +
              (index === step ? 'border-primary bg-primary text-primary-foreground' : index < step ? 'border-primary text-foreground' : 'text-muted-foreground')
            }
          >
            <span className="num">{index + 1}</span>. {name}{index < step && <span className="sr-only"> (đã xong)</span>}
          </li>
        ))}
      </ol>

      <section className="space-y-4" aria-label="Chọn nhóm và tệp">
        {multipleGroups ? (
          <div className="max-w-sm space-y-2">
            <Label htmlFor={ids.group}>Nộp cho nhóm</Label>
            <NativeSelect id={ids.group} value={groupId} onChange={(event) => setGroupId(event.target.value)} disabled={busy !== null}>
              {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </NativeSelect>
          </div>
        ) : (
          <p className="text-sm">Nộp cho nhóm: <strong>{groupName}</strong></p>
        )}
        <UploadDropzone maxBytes={MAX_CSV_BYTES} onFileText={onFileText} disabled={busy !== null} />
        {file && (
          <p className="text-sm text-muted-foreground">
            Đã tải tệp CSV: <span className="font-medium text-foreground">{file.name}</span>
            {' '}(<span className="num">{Math.max(1, Math.round(file.text.length / 1024))}</span> KB). Bạn có thể xem báo cáo chất lượng dữ liệu bên dưới.
          </p>
        )}
      </section>

      <div aria-live="polite" role="status" className="min-h-5 text-sm">
        {busy === 'preview' && 'Đang kiểm tra dữ liệu…'}
        {busy === 'submit' && 'Đang nộp Run…'}
        {done}
      </div>
      {error && <p role="alert" className="rounded-md border border-destructive p-3 text-sm text-destructive">{error}</p>}

      {preview && (
        <section className="space-y-6" aria-label="Kiểm tra dữ liệu và ghép cột">
          <div className="flex items-center gap-4 rounded-lg border bg-card p-3">
            <Image
              src={preview.ok ? '/illustrations/upload-thanh-cong.png' : '/illustrations/upload-loi-csv.png'}
              alt="" width={96} height={96} className="size-20 shrink-0 dark:brightness-150"
            />
            <p className="text-sm font-medium">
              {preview.ok ? 'Tệp đọc được. Hãy kiểm tra cách ghép cột rồi tiếp tục.' : 'Tệp chưa dùng được. Hãy sửa theo các lỗi bên dưới.'}
            </p>
          </div>
          <QualityReportView report={preview.report} />
          {preview.header.length > 0 && (
            <ColumnMappingForm
              header={preview.header}
              schema={task.schema}
              suggested={preview.suggestedMapping}
              timeUnitGuess={preview.report.timeUnitGuess}
              onConfirm={onConfirmMapping}
            />
          )}
          {!preview.ok && preview.header.length === 0 && (
            <p className="text-sm">Hãy sửa tệp theo các lỗi ở trên rồi chọn lại tệp CSV.</p>
          )}
        </section>
      )}

      {ready && result && (
        <section className="space-y-6" aria-labelledby={`${ids.label}-heading`}>
          <h2 id={`${ids.label}-heading`} className="text-lg font-semibold">Xem trước và nộp</h2>
          <p className="text-sm text-muted-foreground">
            Đây là bản xem trước. Khi bạn bấm nộp, máy chủ sẽ đọc lại tệp và tính chỉ số lần nữa trên toàn bộ{' '}
            <span className="num">{result.fullLength}</span> mẫu.
          </p>
          <RunViewer
            runs={viewerRuns} mode={task.mode} panels={panels} annotations={annotations}
            ariaLabel={`Xem trước đồ thị của ${label.trim() || 'Run mới'}`} fileBase="xem-truoc" shareable={false}
          />
          <MetricsList
            mode={task.mode} yUnit={yUnit} metrics={result.metrics} notes={result.notes}
            caption={`Chỉ số xem trước, tính trên toàn bộ ${result.fullLength} mẫu.`}
          />
          <form onSubmit={submit} className="max-w-xl space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor={ids.label}>Tên Run</Label>
              <Input
                id={ids.label} value={label} onChange={(event) => setLabel(event.target.value)} required maxLength={80}
                aria-invalid={!!labelError} aria-describedby={labelError ? ids.labelError : undefined}
              />
              {labelError && <p id={ids.labelError} className="text-sm text-destructive">{labelError}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor={ids.tags}>Thẻ (không bắt buộc)</Label>
              <Input
                id={ids.tags} value={tagText} onChange={(event) => setTagText(event.target.value)}
                aria-invalid={!!tagsError || tooMany} aria-describedby={`${ids.tagsHelp}${tagsError ? ` ${ids.tagsError}` : ''}`}
              />
              <p id={ids.tagsHelp} className="text-sm text-muted-foreground">
                Ghi chú ngắn để lọc Run sau này, cách nhau bằng dấu phẩy. Tối đa {MAX_TAGS} thẻ, mỗi thẻ {MAX_TAG_LENGTH} ký tự. Ví dụ: kp-2, simulink.
              </p>
              {(tagsError || tooMany) && <p id={ids.tagsError} className="text-sm text-destructive">{tagsError ?? `Tối đa ${MAX_TAGS} thẻ.`}</p>}
            </div>
            <Button type="submit" disabled={busy !== null || done !== '' || label.trim() === '' || tooMany}>
              {busy === 'submit' ? 'Đang nộp…' : 'Nộp Run'}
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
