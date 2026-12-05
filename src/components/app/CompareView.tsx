'use client';

import { useRouter } from 'next/navigation';
import { useId, useMemo, useState } from 'react';

import { EmptyState } from '@/components/app/EmptyState';
import { MetricsTable, RunPicker, downloadBlobs, exportFigureSet, type MetricFlag, type MetricRow } from '@/components/lab';
import { formatVi } from '@/components/scope/format';
import type { Annotation } from '@/components/scope/types';
import { RunViewer } from '@/components/app/RunViewer';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { buildAnnotations, buildPanels } from '@/lib/domain/annotate';
import { computeDifference, defaultTolerance } from '@/lib/domain/difference';
import { metricDefs, primaryMetric } from '@/lib/domain/metrics';
import { OUTLIER_NOTE } from '@/lib/domain/status';
import { MAX_COMPARE_RUNS } from '@/lib/limits';
import { compareMetrics } from '@/lib/metrics';
import type { ComparedRun } from '@/lib/server/queries';
import type { AnalysisMode, SignalKey } from '@/lib/types';

interface Props {
  taskId: string;
  mode: AnalysisMode;
  yUnit: string | undefined;
  available: { id: string; label: string }[];
  runs: ComparedRun[];
  initialQuery: string;
}

const TEXT = {
  needMore: 'Chọn từ 2 đến 4 Run cùng bài để so sánh.',
  noOverlap: 'Hai Run chưa có khoảng thời gian chung. Bạn hãy chọn cặp Run khác để xem đồ thị hiệu.',
  noSignal: 'Một trong hai Run không có tín hiệu để lấy hiệu. Bạn hãy chọn cặp Run khác.',
} as const;

export function CompareView({ taskId, mode, yUnit, available, runs, initialQuery }: Props) {
  const router = useRouter();
  const ids = { a: useId(), b: useId() };
  const [aId, setAId] = useState(runs[0]?.id ?? '');
  const [bId, setBId] = useState(runs[1]?.id ?? '');
  const [message, setMessage] = useState('');

  const selectedIds = useMemo(() => runs.map((run) => run.id), [runs]);
  const a = runs.find((run) => run.id === aId) ?? runs[0];
  const b = runs.find((run) => run.id === bId && run.id !== a?.id) ?? runs.find((run) => run.id !== a?.id);

  const tolerance = useMemo(() => defaultTolerance(mode, mode === 'STEP' ? a?.step ?? null : a?.tracking ?? null), [mode, a]);
  const difference = useMemo(
    () => (a && b ? computeDifference(mode, a.series, b.series, tolerance) : null),
    [a, b, mode, tolerance],
  );

  const panels = useMemo(() => {
    const merged = new Map<string, ReturnType<typeof buildPanels>[number]>();
    for (const run of runs) for (const panel of buildPanels(mode, run.series, yUnit)) {
      const known = merged.get(panel.id);
      if (!known) merged.set(panel.id, panel);
    }
    const base = [...merged.values()];
    if (difference?.data) base.push({ id: 'diff', kind: 'diff', signals: [], yLabel: 'Hiệu A − B' });
    return base;
  }, [runs, mode, yUnit, difference]);

  const annotations = useMemo<Annotation[]>(
    () => (a ? buildAnnotations(mode, a.step, a.tracking, a.series).map((mark) => ({ ...mark, runId: mark.kind === 'vline' || mark.kind === 'point' ? a.id : undefined })) : []),
    [a, mode],
  );

  const columns = runs.map((run) => ({ id: run.id, label: run.label }));
  const rows = useMemo<MetricRow[]>(() => metricDefs(mode, yUnit)
    .filter((def) => runs.some((run) => run.metrics[def.key] !== undefined))
    .map((def) => ({
      id: def.key, label: def.label, unit: def.unit, better: def.better, digits: def.digits,
      values: Object.fromEntries(runs.map((run) => [run.id, run.metrics[def.key] ?? null])),
    })), [runs, mode, yUnit]);
  const flags = useMemo<MetricFlag[]>(() => runs.filter((run) => run.groupOutlier)
    .map((run) => ({ rowId: primaryMetric(mode).key, columnId: run.id, reason: OUTLIER_NOTE })), [runs, mode]);

  const pair = useMemo(() => {
    if (!a || !b) return [];
    const lower = Object.fromEntries(metricDefs(mode, yUnit).map((d) => [d.key, d.better === 'lower']));
    const defs = new Map(metricDefs(mode, yUnit).map((d) => [d.key, d]));
    return compareMetrics(a.metrics, b.metrics, lower).filter((row) => defs.has(row.key))
      .sort((x, y) => [...defs.keys()].indexOf(x.key) - [...defs.keys()].indexOf(y.key))
      .map((row) => ({ ...row, def: defs.get(row.key)! }));
  }, [a, b, mode, yUnit]);

  function changeSelection(next: string[]) {
    const params = new URLSearchParams();
    for (const id of next) params.append('run', id);
    const preset = new URLSearchParams(initialQuery).get('preset');
    if (preset) params.set('preset', preset);
    router.replace(`/tasks/${taskId}/compare?${params.toString()}`);
  }

  async function exportFigures() {
    setMessage('');
    try {
      const signals: SignalKey[] = mode === 'STEP' ? ['y', 'u'] : ['y', 'e', 'u'];
      const files = await exportFigureSet(
        runs.map((run) => ({ id: run.id, label: run.label, joints: { j1: run.series } })),
        [{ id: 'j1', index: 1 }], signals,
      );
      if (!files.length) throw new Error('empty');
      await downloadBlobs(files);
      setMessage(`Đã xuất ${files.length} ảnh đồ thị kiểu báo cáo.`);
    } catch {
      setMessage('Chưa xuất được ảnh. Bạn hãy thử xuất lại.');
    }
  }

  const picker = (
    <RunPicker runs={available} selectedIds={selectedIds} max={MAX_COMPARE_RUNS} onChange={changeSelection} />
  );

  if (runs.length < 2 || !a || !b) {
    return (
      <div className="space-y-4">
        <EmptyState image="empty-compare" size="sm" headingLevel={2} title="Chưa chọn đủ Run">
          <p role="status" className="font-medium">{TEXT.needMore}</p>
        </EmptyState>
        {picker}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <details className="rounded-lg border bg-card p-3" open={false}>
        <summary className="cursor-pointer font-medium">Đổi các Run đang so sánh ({runs.length})</summary>
        <div className="pt-3">{picker}</div>
      </details>

      <section aria-labelledby="signals-heading" className="space-y-3">
        <h2 id="signals-heading" className="text-xl font-semibold">Tín hiệu các Run</h2>
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1">
            <Label htmlFor={ids.a}>Run A (đồ thị hiệu A − B)</Label>
            <NativeSelect id={ids.a} value={a.id} onChange={(e) => setAId(e.target.value)}>
              {runs.filter((run) => run.id !== b.id).map((run) => <option key={run.id} value={run.id}>{run.label}</option>)}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor={ids.b}>Run B</Label>
            <NativeSelect id={ids.b} value={b.id} onChange={(e) => setBId(e.target.value)}>
              {runs.filter((run) => run.id !== a.id).map((run) => <option key={run.id} value={run.id}>{run.label}</option>)}
            </NativeSelect>
          </div>
          <Button type="button" variant="outline" onClick={exportFigures}>Xuất bộ ảnh kiểu báo cáo</Button>
        </div>
        {difference?.reason === 'no-overlap' && <p role="alert" className="text-sm font-medium text-destructive">{TEXT.noOverlap}</p>}
        {difference?.reason === 'no-signal' && <p role="alert" className="text-sm font-medium text-destructive">{TEXT.noSignal}</p>}
        <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{message}</p>
        <RunViewer
          runs={runs.map((run) => ({ id: run.id, label: run.label, series: run.series }))}
          mode={mode} panels={panels} annotations={annotations}
          diff={difference?.data && a && b ? { aRunId: a.id, bRunId: b.id, tolerance, signal: difference.signal } : undefined}
          diffData={difference?.data ?? undefined}
          ariaLabel="Đồ thị so sánh các Run" initialQuery={initialQuery}
          fileBase={`cln-so-sanh-${taskId}`} shareRunIds={selectedIds}
        />
        {difference?.data && (
          <p className="text-sm text-muted-foreground">
            Dải dung sai của đồ thị hiệu: ±<span className="num">{formatVi(tolerance, 4)}</span>{yUnit ? ` ${yUnit}` : ''}. Đoạn vượt dải được tô màu cảnh báo trên đồ thị.
          </p>
        )}
      </section>

      <section aria-labelledby="metrics-heading" className="space-y-3">
        <h2 id="metrics-heading" className="text-xl font-semibold">So sánh chỉ số</h2>
        <MetricsTable columns={columns} rows={rows} flags={flags} />
      </section>

      <section aria-labelledby="pair-heading" className="space-y-3">
        <h2 id="pair-heading" className="text-xl font-semibold">Chênh lệch giữa A và B</h2>
        <Table>
          <TableCaption>A: {a.label}. B: {b.label}. Chênh lệch tính là B − A.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Chỉ số</TableHead>
              <TableHead scope="col" className="text-end">A</TableHead>
              <TableHead scope="col" className="text-end">B</TableHead>
              <TableHead scope="col" className="text-end">B − A</TableHead>
              <TableHead scope="col" className="text-end">Thay đổi (%)</TableHead>
              <TableHead scope="col">Tốt hơn</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pair.map((row) => {
              const show = (v: number | null) => (v === null ? '—' : formatVi(v, row.def.digits));
              return (
                <TableRow key={row.key}>
                  <th scope="row" className="p-2 text-start font-medium">{row.def.label}{row.def.unit ? ` (${row.def.unit})` : ''}</th>
                  <TableCell className="num text-end">{show(row.a)}</TableCell>
                  <TableCell className="num text-end">{show(row.b)}</TableCell>
                  <TableCell className="num text-end">{show(row.delta)}</TableCell>
                  <TableCell className="num text-end">{row.pctChange === null ? '—' : formatVi(row.pctChange, 1)}</TableCell>
                  <TableCell>{row.better === 'a' ? 'A' : row.better === 'b' ? 'B' : row.better === 'tie' ? 'Hòa' : '—'}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
