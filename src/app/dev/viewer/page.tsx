'use client';

import { Suspense, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import {
  decodeViewState, defaultPanels, encodeViewState, formatVi, resetView, ScopeViewer, setCursors,
  type Annotation, type ChartPreset, type Range, type ScopeDifferenceData, type ScopeViewerHandle, type ScopeViewerProps,
  type ViewerRun,
} from '@/components/scope';
import { downloadBlob } from '@/components/scope/download';
import type { AnalysisMode, SignalKey } from '@/lib/types';

const STYLES: Record<ChartPreset, string> = { scope: 'Scope', dark: 'Tối', report: 'Báo cáo' };
const TOLERANCE = 0.04;

function demoRuns(mode: AnalysisMode, stress: boolean): ViewerRun[] {
  const count = stress ? 2000 : 401;
  const time = Array.from({ length: count }, (_, index) => 8 * index / (count - 1));
  const labels = ['PID', 'SMC', 'AFSMC có nhiễu', 'PID B', 'SMC B', 'AFSMC B'];
  return labels.slice(0, stress ? 6 : 3).map((label, runIndex) => {
    let seed = runIndex + 308;
    const ref: number[] = [];
    const y: number[] = [];
    const e: number[] = [];
    const u: number[] = [];
    for (const t of time) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = runIndex === 2 ? (seed / 2 ** 32 - 0.5) * 0.038 : 0;
      const target = mode === 'STEP' ? 1 : Math.sin(1.25 * t);
      const error = mode === 'STEP'
        ? Math.exp(-(0.9 + 0.34 * runIndex) * t) * (Math.cos(3.9 * t) + 0.31 * Math.sin(3.9 * t))
        : (0.26 - 0.03 * runIndex) * Math.exp(-t * (0.8 + 0.35 * runIndex)) * Math.cos(2.5 * t)
          + (0.029 - 0.004 * runIndex) * Math.sin(1.25 * t - 0.45);
      const measured = target - error + noise;
      ref.push(target);
      y.push(measured);
      e.push(target - measured);
      u.push(0.48 * target + 1.7 * (target - measured));
    }
    return { id: 'run-' + (runIndex + 1), label, series: { t: time, ref, y, u, e } };
  });
}

function demoAnnotations(mode: AnalysisMode, run: ViewerRun | undefined): Annotation[] {
  const t = run?.series.t;
  const y = run?.series.y;
  const error = run?.series.e;
  if (!t?.length || !y?.length || !error?.length || !run) return [];
  const panelId = mode === 'STEP' ? 'response' : 'error';
  const tolerance = mode === 'STEP' ? 0.02 : TOLERANCE;
  const center = mode === 'STEP' ? 1 : 0;
  const marks: Annotation[] = [
    { panelId, kind: 'hband', from: center - tolerance, to: center + tolerance, label: 'Dải sai số' },
  ];
  const outside = error.findLastIndex((value) => Math.abs(value) > tolerance);
  const settled = t[outside + 1];
  if (settled !== undefined) {
    marks.push({
      panelId, runId: run.id, kind: 'vline', at: settled,
      label: (mode === 'STEP' ? 'Xác lập' : 'Hội tụ') + ' t = ' + formatVi(settled, 2) + ' s',
    });
  }
  if (mode === 'STEP') {
    const index = y.reduce((peak, value, i) => value > y[peak] ? i : peak, 0);
    marks.push({
      panelId, runId: run.id, kind: 'point', t: t[index], y: y[index],
      label: 'Vọt lố ' + formatVi((y[index] - 1) * 100, 1) + '%',
    });
  }
  return marks;
}

function demoDifference(a: ViewerRun, b: ViewerRun, signal: SignalKey): ScopeDifferenceData | undefined {
  const t = a.series.t;
  const aValues = a.series[signal];
  const bValues = b.series[signal];
  if (!aValues || !bValues || t !== b.series.t) return undefined;
  const values = aValues.map((value, i) => value - bValues[i]);
  const toleranceSegments: Range[] = [];

  for (let i = 1; i < t.length; i++) {
    const y0 = values[i - 1];
    const dy = values[i] - y0;
    const cuts = [0, 1, ...[-TOLERANCE, TOLERANCE].map((bound) => (bound - y0) / dy)
      .filter((cut) => cut > 0 && cut < 1)].sort((left, right) => left - right);
    for (let j = 1; j < cuts.length; j++) {
      const mid = (cuts[j - 1] + cuts[j]) / 2;
      if (Math.abs(y0 + mid * dy) <= TOLERANCE) continue;
      const from = cuts[j - 1] === 0 ? t[i - 1] : t[i - 1] + (t[i] - t[i - 1]) * cuts[j - 1];
      const to = cuts[j] === 1 ? t[i] : t[i - 1] + (t[i] - t[i - 1]) * cuts[j];
      const last = toleranceSegments[toleranceSegments.length - 1];
      if (last?.[1] === from) last[1] = to;
      else toleranceSegments.push([from, to]);
    }
  }
  return { t, values, toleranceSegments };
}

const control = 'rounded-md border border-slate-400 bg-white px-3 py-2 text-sm font-medium text-slate-950';
const toggle = control + ' aria-pressed:bg-slate-900 aria-pressed:text-white';

function ViewerDemo() {
  const params = useSearchParams();
  const stress = params.get('stress') === '1';
  const [initial] = useState(() => decodeViewState(new URLSearchParams(params.toString())));
  const [mode, setMode] = useState<AnalysisMode>(() => params.get('mode') === 'TRACKING' ? 'TRACKING' : 'STEP');
  const [preset, setPreset] = useState<ChartPreset>(initial.preset);
  const [viewState, setViewState] = useState(initial.viewState);
  const [bandOn, setBandOn] = useState(false);
  const [diffOn, setDiffOn] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [exportPreset, setExportPreset] = useState<'current' | 'report'>('report');
  const [exportPanel, setExportPanel] = useState('response');
  const [message, setMessage] = useState('');
  const [exporting, setExporting] = useState(false);
  const viewer = useRef<ScopeViewerHandle>(null);

  const runs = useMemo(() => {
    const all = demoRuns(mode, stress);
    const selected = all.filter((run) => initial.runIds.includes(run.id));
    return selected.length ? selected : all;
  }, [mode, stress, initial.runIds]);
  const panels = useMemo(() => {
    const base = defaultPanels(mode);
    if (mode === 'TRACKING') {
      base[0].yLabel = 'Joint 1 position (rad)';
      base[1].yLabel = 'Tracking Error 1 (rad)';
    }
    if (diffOn) base.push({ id: 'diff', kind: 'diff', signals: [], yLabel: 'Hiệu A − B' });
    return base;
  }, [mode, diffOn]);
  const annotations = useMemo(() => bandOn ? demoAnnotations(mode, runs[0]) : undefined, [bandOn, mode, runs]);
  const a = runs[0];
  const b = runs[1];
  const signal = mode === 'STEP' ? 'y' : 'e';
  const diff = useMemo<ScopeViewerProps['diff']>(() => a && b ? {
    aRunId: a.id, bRunId: b.id, signal, tolerance: TOLERANCE,
  } : undefined, [a, b, signal]);
  const diffData = useMemo(() => diffOn && a && b ? demoDifference(a, b, signal) : undefined,
    [diffOn, a, b, signal]);

  function chooseMode(next: AnalysisMode) {
    setMode(next);
    setViewState(resetView());
    setExportPanel('response');
  }

  function toggleCursors() {
    setViewState((state) => {
      const [start, end] = state.xRange ?? [0, 8];
      return setCursors(state, [0, 8], state.cursors ? null : [
        start + (end - start) * 0.25, start + (end - start) * 0.7,
      ]);
    });
  }

  function shareView() {
    const query = new URLSearchParams(encodeViewState({ runIds: runs.map((run) => run.id), preset, viewState }));
    query.set('mode', mode);
    if (stress) query.set('stress', '1');
    window.history.replaceState(null, '', '?' + query.toString());
    setMessage('Đã cập nhật địa chỉ để chia sẻ góc nhìn.');
  }

  async function save(format: 'png' | 'svg') {
    if (!viewer.current) return;
    setExporting(true);
    try {
      const blob = await viewer.current.exportImage({
        format, panelId: exportPanel, preset: exportPreset === 'current' ? undefined : 'report',
      });
      downloadBlob(blob, 'cln-' + exportPanel + '.' + format);
      setMessage('Đã tạo ảnh ' + format.toUpperCase() + '.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể xuất ảnh.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 text-slate-950">
      <h1 className="text-2xl font-semibold">Đồ thị thí nghiệm điều khiển</h1>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">Chế độ
          <select value={mode} className={control}
            onChange={(event) => chooseMode(event.currentTarget.value === 'STEP' ? 'STEP' : 'TRACKING')}>
            <option value="STEP">Đáp ứng bước</option>
            <option value="TRACKING">Bám quỹ đạo</option>
          </select>
        </label>
        <label className="flex items-center gap-2">Kiểu đồ thị
          <select value={preset} className={control}
            onChange={(event) => setPreset(event.currentTarget.value as ChartPreset)}>
            {Object.entries(STYLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button className={toggle} type="button" aria-pressed={bandOn} onClick={() => setBandOn(!bandOn)}>Dải và mốc đo</button>
        <button className={toggle} type="button" aria-pressed={!!viewState.cursors} onClick={toggleCursors}>Con trỏ A/B</button>
        <button className={toggle} type="button" aria-pressed={diffOn} disabled={!b}
          onClick={() => {
            if (diffOn && exportPanel === 'diff') setExportPanel('response');
            setDiffOn(!diffOn);
          }}>Hiệu A − B</button>
        <button className={toggle} type="button" aria-pressed={showTable} onClick={() => setShowTable(!showTable)}>Bảng số liệu</button>
        <button className={control} type="button" onClick={() => viewer.current?.resetView()}>Đặt lại</button>
      </div>
      <ScopeViewer ref={viewer} ariaLabel="Scope thí nghiệm" runs={runs} panels={panels}
        preset={preset} viewState={viewState} onViewStateChange={setViewState}
        annotations={annotations} diff={diff} diffData={diffData} showTable={showTable} />
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">Ô xuất ảnh
          <select className={control} value={exportPanel} onChange={(event) => setExportPanel(event.currentTarget.value)}>
            {panels.map((panel) => <option key={panel.id} value={panel.id}>{panel.yLabel}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">Kiểu ảnh
          <select className={control} value={exportPreset}
            onChange={(event) => setExportPreset(event.currentTarget.value === 'report' ? 'report' : 'current')}>
            <option value="report">Báo cáo</option>
            <option value="current">Đang xem</option>
          </select>
        </label>
        <button className={control} type="button" disabled={exporting} onClick={() => void save('png')}>Xuất PNG</button>
        <button className={control} type="button" disabled={exporting} onClick={() => void save('svg')}>Xuất SVG</button>
        <button className={control} type="button" onClick={shareView}>Lưu góc nhìn vào URL</button>
      </div>
      <p role="status" className="min-h-6 text-sm">{message}</p>
    </main>
  );
}

export default function ViewerPage() {
  return <Suspense fallback={<p>Đang tải đồ thị…</p>}><ViewerDemo /></Suspense>;
}
