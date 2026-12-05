'use client';

import { useMemo, useRef, useState } from 'react';

import {
  BodePlot, ColumnMappingForm, ConvergenceCurve, downloadBlobs, exportFigureSet, JointHeatmap,
  JointSmallMultiples, MetricsTable, PoleZeroMap, QualityReportView, RunPicker, ScatterViewer,
  UploadDropzone, ViewerToolbar, type FigureJoint, type FigureRun,
} from '@/components/lab';
import { downloadBlob } from '@/components/scope/download';
import { resetView, ScopeViewer, setCursors, type ChartPreset, type PanelSpec, type ScopeViewerHandle } from '@/components/scope';
import { Button } from '@/components/ui/button';
import type { QualityReport, Series, TaskSchema } from '@/lib/types';

const header = ['t_ms', 'q_d', 'q'];
const schema: TaskSchema = {
  mode: 'TRACKING',
  columns: [
    { role: 'time', required: true, unit: 's' },
    { role: 'ref', required: true, unit: 'rad' },
    { role: 'y', required: true, unit: 'rad' },
  ],
};
const suggested = { time: 't_ms', ref: 'q_d', y: 'q' };
const report: QualityReport = {
  ok: true, rowsRead: 101, rowsKept: 100, rowsDropped: 1, hasBOM: true,
  delimiter: ';', decimal: ',', timeUnitGuess: 'ms',
  issues: [
    { level: 'warning', code: 'MISSING_SAMPLE', message: 'Bỏ một dòng thiếu giá trị đo.', rows: [18], column: 'q' },
    { level: 'info', code: 'TIME_UNIT', message: 'Cột thời gian có thể dùng mili giây.', column: 't_ms' },
  ],
};

const joints: FigureJoint[] = Array.from({ length: 6 }, (_, i) => ({ id: 'j' + (i + 1), index: i + 1 }));
const time = Array.from({ length: 241 }, (_, index) => index / 40);
const labels = ['PID', 'SMC', 'AFSMC'];
const runs: FigureRun[] = labels.map((label, i) => ({
  id: 'r' + (i + 1), label,
  joints: Object.fromEntries(joints.map((joint) => {
    const ref = time.map((t) => Math.sin(1.1 * t + joint.index / 5));
    const e = time.map((t) => 0.34 * Math.exp(-(0.9 + i / 2) * t) * Math.cos(2.5 * t + joint.index / 6));
    const y = ref.map((value, index) => value - e[index]);
    const series: Series = { t: time, ref, y, e };
    return [joint.id, series];
  })),
}));
const metricColumns = runs.map(({ id, label }) => ({ id, label }));
const metrics = [{ id: 'rmse', label: 'RMSE (rad)' }];
const jointMetrics = joints.map(({ index, id }) => {
  const error = runs[2].joints[id].e ?? [];
  const rmse = Math.sqrt(error.reduce((sum, value) => sum + value ** 2, 0) / error.length);
  return { id, label: 'Joint ' + index, values: { rmse } };
});
const frequency = Array.from({ length: 211 }, (_, i) => 10 ** (-1.5 + i / 70));
const bode = {
  omegaRadPerSec: frequency,
  magnitudeDb: frequency.map((w) => 20 * Math.log10(5 / (1 + w * w) ** 1.5)),
  phaseDeg: frequency.map((w) => -3 * Math.atan(w) * 180 / Math.PI),
};
const gainCrossover = Math.sqrt(5 ** (2 / 3) - 1);
const margins = {
  gainCrossoverRadPerSec: gainCrossover, phaseCrossoverRadPerSec: Math.sqrt(3),
  gainMarginDb: 20 * Math.log10(8 / 5), phaseMarginDeg: 180 - 3 * Math.atan(gainCrossover) * 180 / Math.PI,
};
const poles = [{ real: -1.3, imag: 2 }, { real: -1.3, imag: -2 }, { real: -2.5, imag: 0 }];
const zeros = [{ real: -0.7, imag: 0 }];
const objective = Array.from({ length: 32 }, (_, iteration) => ({ iteration, value: 0.9 * (0.82 ** iteration) + 0.006 }));
const points = [
  { id: 'r1', label: 'PID', x: 0.8, y: 0.14, pareto: true },
  { id: 'r2', label: 'SMC', x: 1.2, y: 0.08, pareto: true },
  { id: 'r3', label: 'AFSMC', x: 1.6, y: 0.11 },
];
const card = 'min-w-0 space-y-4 rounded-xl border border-slate-400 bg-white p-4';

export default function LabDemoPage() {
  const [pickedFile, setPickedFile] = useState('');
  const [scale, setScale] = useState<number | null>(null);
  const [activeJoint, setActiveJoint] = useState(joints[0]);
  const [selection, setSelection] = useState(['r1', 'r2', 'r3']);
  const [preset, setPreset] = useState<ChartPreset>('scope');
  const [view, setView] = useState(resetView);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const viewer = useRef<ScopeViewerHandle>(null);
  const chartSection = useRef<HTMLElement>(null);
  const jointName = 'Joint ' + activeJoint.index;
  const selectedRuns = useMemo(() => runs
    .filter((run) => selection.includes(run.id)).map(({ id, label, joints }) => ({ id, label, series: joints[activeJoint.id] })),
  [activeJoint, selection]);
  const panels = useMemo<PanelSpec[]>(() => [
    { id: 'position', signals: ['ref', 'y'], yLabel: jointName + ' position (rad)' },
    { id: 'error', signals: ['e'], yLabel: 'Tracking Error ' + activeJoint.index + ' (rad)' },
  ], [jointName, activeJoint.index]);
  const rmse = Object.fromEntries(runs.map((run) => {
    const error = run.joints[activeJoint.id].e ?? [];
    return [run.id, Math.sqrt(error.reduce((sum, value) => sum + value ** 2, 0) / error.length)];
  }));

  function openJoint(name: string) {
    const joint = joints.find(({ index }) => 'Joint ' + index === name);
    if (!joint) return;
    setActiveJoint(joint);
    setView(resetView());
    chartSection.current?.focus();
  }

  async function save(format: 'png' | 'svg') {
    try {
      if (!viewer.current) return;
      const blob = await viewer.current.exportImage({ format, preset: 'report', panelId: 'position' });
      downloadBlob(blob, 'joint' + activeJoint.index + '_position.' + format);
      setMessage('Đã tạo ảnh ' + format.toUpperCase() + '.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể xuất ảnh.');
    }
  }

  async function saveSet() {
    setSaving(true);
    try {
      const files = await exportFigureSet(runs.filter(({ id }) => selection.includes(id)), [activeJoint], ['y', 'e']);
      await downloadBlobs(files);
      setMessage('Đã tạo ' + files.length + ' ảnh cho ' + jointName + '.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể xuất bộ ảnh.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-8 text-slate-950">
      <h1 className="text-2xl font-semibold">Thành phần sổ thí nghiệm</h1>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className={card}>
          <UploadDropzone maxBytes={2_000_000} onFileText={(contents, name) => {
            setPickedFile(name + ' · ' + contents.length + ' ký tự');
          }} />
          {pickedFile && <p role="status" className="text-sm">{pickedFile}</p>}
        </div>
        <div className={card}>
          <QualityReportView report={report} />
        </div>
        <div className={card}>
          <ColumnMappingForm header={header} schema={schema} suggested={suggested} timeUnitGuess="ms"
            onConfirm={(_, timeScale) => setScale(timeScale)} />
          {scale !== null && <p role="status" className="text-sm">Hệ số thời gian {scale.toLocaleString('vi-VN')}</p>}
        </div>
      </div>
      <section ref={chartSection} tabIndex={-1} aria-label={'Viewer ' + jointName} className={card}>
        <h2 className="text-lg font-semibold">{jointName}</h2>
        <RunPicker runs={runs} selectedIds={selection} max={6} onChange={setSelection} />
        <ViewerToolbar preset={preset} onPresetChange={setPreset} onReset={() => viewer.current?.resetView()}
          cursorsOn={!!view.cursors} onToggleCursors={() => {
            setView((state) => setCursors(state, [0, 6], state.cursors ? null : [1.4, 4.3]));
          }} onExport={(format) => void save(format)} />
        <ScopeViewer ref={viewer} runs={selectedRuns} panels={panels} preset={preset}
          viewState={view} onViewStateChange={setView} ariaLabel="Scope sáu khớp" />
        <MetricsTable columns={metricColumns.filter(({ id }) => selection.includes(id))}
          rows={[{ id: 'rmse', label: 'RMSE', unit: 'rad', values: rmse, better: 'lower' }]}
          flags={[{ rowId: 'rmse', columnId: 'r1', reason: 'Mẫu minh họa cho cờ cảnh báo.' }]} />
        <Button type="button" variant="outline" onClick={() => void saveSet()} disabled={saving}>Xuất bộ ảnh của khớp</Button>
        {message && <p role="status" className="text-sm">{message}</p>}
      </section>
      <div className={card}>
        <JointSmallMultiples joints={joints.map(({ id, index }) => ({ name: 'Joint ' + index, series: runs[0].joints[id] }))}
          onOpenJoint={openJoint} />
        <JointHeatmap joints={jointMetrics} metrics={metrics} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={card}><ScatterViewer points={points} xLabel="K" yLabel="RMSE (rad)" onSelectRun={(id) => {
          setSelection((ids) => ids.includes(id) ? ids : [...ids, id]);
          setMessage('Đã chọn Run ' + (runs.find((run) => run.id === id)?.label ?? id) + '.');
          chartSection.current?.focus();
        }} /></div>
        <div className={card}><ConvergenceCurve history={objective} /></div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={card}><BodePlot data={bode} margins={margins} /></div>
        <div className={card}><PoleZeroMap poles={poles} zeros={zeros} /></div>
      </div>
    </main>
  );
}
