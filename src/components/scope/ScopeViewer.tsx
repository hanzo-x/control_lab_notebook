'use client';

import {
  forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties,
} from 'react';

import { CursorReadout } from '@/components/scope/CursorReadout';
import { timeExtent, viewerRuns } from '@/components/scope/data';
import type { ChartFrame } from '@/components/scope/engine/options';
import { PlotPanel, type PointerTool } from '@/components/scope/PlotPanel';
import { makePlots, patternCss, plotYExtent, runStroke } from '@/components/scope/plotModel';
import { PRESETS } from '@/components/scope/presets';
import { ScopeTable } from '@/components/scope/ScopeTable';
import type { ScopeExportOptions, ScopeViewerHandle, ScopeViewerProps, ViewState } from '@/components/scope/types';
import { clampRange, resetView, setCursors } from '@/components/scope/viewState';

import '@/components/scope/scope.css';

function useViewDispatch(viewState: ViewState, onChange: ScopeViewerProps['onViewStateChange']) {
  const current = useRef(viewState);
  const listener = useRef(onChange);
  const animation = useRef<number | null>(null);
  useLayoutEffect(() => { current.current = viewState; }, [viewState]);
  useLayoutEffect(() => { listener.current = onChange; }, [onChange]);
  useEffect(() => () => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  }, []);

  const update = useCallback((change: (state: ViewState) => ViewState) => {
    const next = change(current.current);
    if (next === current.current) return;
    current.current = next;
    if (animation.current !== null) return;
    animation.current = requestAnimationFrame(() => {
      animation.current = null;
      listener.current(current.current);
    });
  }, []);
  const reset = useCallback(() => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
    current.current = resetView();
    listener.current(current.current);
  }, []);
  return { update, reset };
}

export const ScopeViewer = forwardRef<ScopeViewerHandle, ScopeViewerProps>(function ScopeViewer({
  runs, panels, preset, viewState, onViewStateChange, annotations, diff, diffData,
  showTable = false, ariaLabel, lineStyleByRun, showGrid,
}, ref) {
  const helpId = useId();
  const [tool, setTool] = useState<PointerTool>('zoom');
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const allowedRuns = useMemo(() => viewerRuns(runs), [runs]);
  const visibleRuns = useMemo(() => allowedRuns.filter((run) => !hidden.has(run.id)), [allowedRuns, hidden]);
  const input = useMemo(() => ({ panels, annotations, diff, diffData, lineStyleByRun, showGrid }),
    [panels, annotations, diff, diffData, lineStyleByRun, showGrid]);
  const plots = useMemo(() => makePlots(input, allowedRuns, hidden, preset), [input, allowedRuns, hidden, preset]);
  const yExtents = useMemo(() => plots.map(plotYExtent), [plots]);
  const extent = useMemo(() => timeExtent(allowedRuns, preset), [allowedRuns, preset]);
  const xRange = useMemo(() => clampRange(viewState.xRange, extent), [viewState.xRange, extent]);
  const cursors = useMemo(() => viewState.cursors?.every(Number.isFinite)
    ? setCursors(resetView(), extent, viewState.cursors).cursors : null, [viewState.cursors, extent]);
  const { update, reset } = useViewDispatch(viewState, onViewStateChange);
  const theme = PRESETS[preset];
  const colors = {
    colorScheme: preset === 'report' ? 'light' : 'dark',
    '--cln-bg': theme.background, '--cln-text': theme.text, '--cln-border': theme.border,
    '--cln-accent': theme.accent, '--cln-band': theme.band, '--cln-font': theme.font,
  } as CSSProperties;

  useImperativeHandle(ref, () => ({
    resetView: reset,
    async exportImage({ format, preset: override, width, height, panelId }: ScopeExportOptions) {
      const style = override ?? preset;
      const outputPlots = style === preset ? plots : makePlots(input, allowedRuns, hidden, style);
      const available = outputPlots.filter((plot) => plot.lines.length > 0);
      const chosen = panelId !== undefined ? available.filter((plot) => plot.id === panelId)
        : style === 'report' ? available.slice(0, 1) : available;
      if (!chosen.length) throw new Error('Chưa có dữ liệu trong ô đồ thị cần xuất.');
      const exportExtent = timeExtent(allowedRuns, style);
      const frames: ChartFrame[] = chosen.map((plot) => ({
        plot, preset: style, xRange: clampRange(viewState.xRange, exportExtent),
        yRange: clampRange(viewState.yRanges[plot.id], plotYExtent(plot)), cursors,
      }));
      const imageWidth = width ?? (height ? Math.round(height * (style === 'report' ? 4 / 3 : 840 / 320 / frames.length))
        : style === 'report' ? 768 : 840);
      const imageHeight = height ?? (style === 'report' ? Math.round(imageWidth * 3 / 4) : 320 * frames.length);
      const { renderImage } = await import('@/components/scope/engine/renderer');
      return renderImage(frames, format, imageWidth, imageHeight);
    },
  }), [preset, plots, input, allowedRuns, hidden, viewState, cursors, reset]);

  function toggleRun(id: string) {
    setHidden((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const overTolerance = plots.some((plot) => plot.lines.some((line) => line.id === 'out-of-tolerance'));
  const hasReference = plots.some((plot) => plot.lines.some((line) => line.signal === 'ref'));
  return (
    <section className="cln-scope" style={colors} data-preset={preset} aria-label={ariaLabel}>
      <div className="cln-scope__controls">
        <div className="cln-scope__tools" role="group" aria-label="Thao tác chuột">
          <button type="button" aria-pressed={tool === 'zoom'} onClick={() => setTool('zoom')}>Chọn vùng</button>
          <button type="button" aria-pressed={tool === 'pan'} onClick={() => setTool('pan')}>Kéo đồ thị</button>
        </div>
        <div className="cln-scope__legend" role="group" aria-label="Chú thích và hiển thị Run">
          {allowedRuns.map((run, index) => (
            <button key={run.id} type="button" aria-pressed={!hidden.has(run.id)} onClick={() => toggleRun(run.id)}>
              <span className="cln-scope__swatch" aria-hidden="true"
                style={{ background: patternCss(runStroke(preset, index, lineStyleByRun)) }} />
              {run.label}
            </button>
          ))}
          {hasReference && <span className="cln-scope__legend-key">
            <span className="cln-scope__swatch" aria-hidden="true" style={{
              background: patternCss({
                color: theme.reference, dash: theme.referencePattern, width: theme.lineWidth,
              }),
            }} />Tham chiếu
          </span>}
          {overTolerance && <span className="cln-scope__legend-key">
            <span className="cln-scope__swatch" aria-hidden="true" style={{
              background: patternCss({ color: theme.danger, dash: [5, 3], width: 3 }),
            }} />Vượt dung sai
          </span>}
        </div>
      </div>
      <p id={helpId} className="cln-scope__help">
        Cuộn hoặc bấm +/− để zoom. Giữ Shift khi kéo để dịch trục. Nhấp đúp hoặc bấm 0 để đặt lại.
        Dùng ←/→ để dịch con trỏ, Shift + ←/→ để dịch trục.
      </p>
      {plots.map((plot, index) => (
        <div className="cln-scope__panel" key={plot.id}>
          <PlotPanel plot={plot} preset={preset} extent={extent} xRange={xRange}
            yExtent={yExtents[index]} yRange={clampRange(viewState.yRanges[plot.id], yExtents[index])}
            cursors={cursors} tool={tool} helpId={helpId} update={update} reset={reset} />
          {cursors && plot.lines.length > 0 && <CursorReadout lines={plot.lines} cursors={cursors} />}
        </div>
      ))}
      {showTable && <ScopeTable runs={visibleRuns} plots={plots} xRange={xRange} />}
    </section>
  );
});
