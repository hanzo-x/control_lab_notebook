'use client';

import { Link2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

import { ViewerToolbar } from '@/components/lab';
import {
  decodeViewState, defaultPanels, encodeViewState, resetView, ScopeViewer, setCursors,
  type Annotation, type PanelSpec, type ScopeDifferenceData, type ScopeViewerHandle, type ScopeViewerProps, type ViewerRun,
} from '@/components/scope';
import { downloadBlob } from '@/components/scope/download';
import { Button } from '@/components/ui/button';
import type { AnalysisMode } from '@/lib/types';

interface Props {
  runs: ViewerRun[];
  mode: AnalysisMode;
  panels?: PanelSpec[];
  annotations?: Annotation[];
  diff?: ScopeViewerProps['diff'];
  diffData?: ScopeDifferenceData;
  ariaLabel: string;
  initialQuery?: string;
  fileBase: string;
  shareRunIds?: string[];
  shareable?: boolean;
}

export function RunViewer({ runs, mode, panels, annotations, diff, diffData, ariaLabel, initialQuery, fileBase, shareRunIds, shareable = true }: Props) {
  const initial = useMemo(() => decodeViewState(new URLSearchParams(initialQuery ?? '')), [initialQuery]);
  const [preset, setPreset] = useState(initial.preset);
  const [viewState, setViewState] = useState(initial.viewState);
  const [showTable, setShowTable] = useState(false);
  const [message, setMessage] = useState('');
  const viewer = useRef<ScopeViewerHandle>(null);
  const shownPanels = useMemo(() => panels ?? defaultPanels(mode), [panels, mode]);

  const timeSpan = useMemo<[number, number]>(() => {
    const starts = runs.map((run) => run.series.t[0]).filter(Number.isFinite);
    const ends = runs.map((run) => run.series.t[run.series.t.length - 1]).filter(Number.isFinite);
    return [Math.min(...starts, 0), Math.max(...ends, 1)];
  }, [runs]);

  function toggleCursors() {
    setViewState((state) => {
      const [start, end] = state.xRange ?? timeSpan;
      return setCursors(state, timeSpan, state.cursors ? null : [start + (end - start) * 0.25, start + (end - start) * 0.7]);
    });
  }

  async function exportImage(format: 'png' | 'svg') {
    if (!viewer.current) return;
    try {
      const blob = await viewer.current.exportImage({ format });
      downloadBlob(blob, `${fileBase}.${format}`);
      setMessage('Đã xuất ảnh đồ thị.');
    } catch {
      setMessage('Chưa xuất được ảnh. Bạn hãy thử xuất lại.');
    }
  }

  async function share() {
    const query = encodeViewState({ runIds: shareRunIds ?? runs.map((run) => run.id), preset, viewState });
    const url = `${window.location.origin}${window.location.pathname}?${query}`;
    window.history.replaceState(null, '', `?${query}`);
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Đã sao chép liên kết, mở lại sẽ thấy đúng góc nhìn này.');
    } catch {
      setMessage('Đã cập nhật địa chỉ trang. Hãy sao chép liên kết từ thanh địa chỉ.');
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div role="group" aria-label="Cách xem dữ liệu" className="flex gap-1">
          <Button type="button" size="sm" variant={showTable ? 'outline' : 'default'} aria-pressed={!showTable} onClick={() => setShowTable(false)}>Đồ thị</Button>
          <Button type="button" size="sm" variant={showTable ? 'default' : 'outline'} aria-pressed={showTable} onClick={() => setShowTable(true)}>Bảng số liệu</Button>
        </div>
        <ViewerToolbar
          preset={preset} onPresetChange={setPreset} onReset={() => { viewer.current?.resetView(); setViewState(resetView()); }}
          cursorsOn={viewState.cursors !== null} onToggleCursors={toggleCursors} onExport={exportImage}
        />
        {shareable && <Button type="button" variant="outline" onClick={share}><Link2 aria-hidden="true" />Chia sẻ góc nhìn</Button>}
      </div>
      <ScopeViewer
        ref={viewer} ariaLabel={ariaLabel} runs={runs} panels={shownPanels} preset={preset}
        viewState={viewState} onViewStateChange={setViewState}
        annotations={annotations} diff={diff} diffData={diffData} showTable={showTable}
      />
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
