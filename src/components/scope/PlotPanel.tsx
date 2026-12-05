'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';

import { ChartCanvas } from '@/components/scope/engine/ChartCanvas';
import { fractionAt, valueAtFraction } from '@/components/scope/engine/geometry';
import { formatVi } from '@/components/scope/format';
import type { PlotData } from '@/components/scope/plotModel';
import type { ChartPreset, Range, ViewState } from '@/components/scope/types';
import { clampRange, clampValue, panX, sameRange, setCursors, zoomX } from '@/components/scope/viewState';

type Point = { x: number; y: number };
export type ViewUpdate = (change: (state: ViewState) => ViewState) => void;
export type PointerTool = 'zoom' | 'pan';

interface PanelProps {
  plot: PlotData;
  preset: ChartPreset;
  extent: Range;
  xRange: Range;
  yExtent: Range;
  yRange: Range;
  cursors: Range | null;
  tool: PointerTool;
  helpId: string;
  update: ViewUpdate;
  reset: () => void;
}

interface Gesture {
  mode: PointerTool | 'cursor';
  pointerId: number;
  cursor: 0 | 1;
  start: Point;
  xRange: Range;
  yRange: Range;
  rect: DOMRect;
}

function layerPoint(clientX: number, clientY: number, rect: DOMRect): Point {
  return {
    x: clampValue((clientX - rect.left) / Math.max(1, rect.width), [0, 1]),
    y: clampValue((rect.bottom - clientY) / Math.max(1, rect.height), [0, 1]),
  };
}

function cursorIndex(target: EventTarget): 0 | 1 | null {
  const id = target instanceof HTMLElement ? target.closest<HTMLElement>('[data-cursor]')?.dataset.cursor : undefined;
  return id === '0' ? 0 : id === '1' ? 1 : null;
}

function span([a, b]: Range) {
  return b - a;
}

function sortedPair(a: number, b: number): Range {
  return [Math.min(a, b), Math.max(a, b)];
}

export function PlotPanel(props: PanelProps) {
  const { plot, preset, extent, xRange, yExtent, yRange, cursors, tool, helpId, update, reset } = props;
  const interaction = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const lastCursor = useRef<0 | 1>(0);
  const wheelFrame = useRef({ xRange, extent, update });
  const [selection, setSelection] = useState<{ start: Point; end: Point } | null>(null);

  useLayoutEffect(() => {
    wheelFrame.current = { xRange, extent, update };
  }, [xRange, extent, update]);

  useEffect(() => {
    const layer = interaction.current;
    if (!layer) return;
    const zoomAtWheel = (event: WheelEvent) => {
      if (gesture.current || !event.deltaY) return;
      event.preventDefault();
      const frame = wheelFrame.current;
      const point = layerPoint(event.clientX, event.clientY, layer.getBoundingClientRect());
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 320 : 1);
      const scale = Math.exp(clampValue(pixels * 0.0018, [-0.6, 0.6]));
      frame.update((state) => {
        const current = clampRange(state.xRange, frame.extent);
        return zoomX(state, frame.extent, scale, valueAtFraction(point.x, current));
      });
    };
    layer.addEventListener('wheel', zoomAtWheel, { passive: false });
    return () => layer.removeEventListener('wheel', zoomAtWheel);
  }, []);

  function startPointer(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current || ![0, 1].includes(event.button)) return;
    const targetCursor = cursorIndex(event.target);
    const rect = event.currentTarget.getBoundingClientRect();
    const start = layerPoint(event.clientX, event.clientY, rect);
    const mode = targetCursor !== null ? 'cursor'
      : event.shiftKey || event.button === 1 ? 'pan' : tool;
    gesture.current = {
      mode, pointerId: event.pointerId, cursor: targetCursor ?? lastCursor.current,
      start, xRange, yRange, rect,
    };
    if (targetCursor !== null && event.target instanceof HTMLElement) {
      lastCursor.current = targetCursor;
      event.target.focus({ preventScroll: true });
    } else event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    if (mode === 'zoom') setSelection({ start, end: start });
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = layerPoint(event.clientX, event.clientY, drag.rect);
    if (drag.mode === 'zoom') {
      setSelection({ start: drag.start, end: point });
      return;
    }
    if (drag.mode === 'cursor') {
      update((state) => {
        if (!state.cursors) return state;
        const next: Range = [...state.cursors];
        next[drag.cursor] = valueAtFraction(point.x, drag.xRange);
        return setCursors(state, extent, next);
      });
      return;
    }
    const delta = (drag.start.x - point.x) * span(drag.xRange);
    const dy = (drag.start.y - point.y) * span(drag.yRange);
    update((state) => {
      const nextX = panX({ ...state, xRange: drag.xRange }, extent, delta).xRange ?? extent;
      const nextY = clampRange([drag.yRange[0] + dy, drag.yRange[1] + dy], yExtent);
      const movedX = !sameRange(clampRange(state.xRange, extent), nextX);
      const movedY = !sameRange(clampRange(state.yRanges[plot.id], yExtent), nextY);
      if (!movedX && !movedY) return state;
      return {
        ...state,
        xRange: movedX ? nextX : state.xRange,
        yRanges: movedY ? { ...state.yRanges, [plot.id]: nextY } : state.yRanges,
      };
    });
  }

  function endPointer(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    gesture.current = null;
    setSelection(null);
    if (cancelled || drag.mode !== 'zoom') return;
    const point = layerPoint(event.clientX, event.clientY, drag.rect);
    const dx = Math.abs(point.x - drag.start.x) * drag.rect.width;
    const dy = Math.abs(point.y - drag.start.y) * drag.rect.height;
    if (dx < 8 && dy < 8) return;
    update((state) => ({
      ...state,
      xRange: dx < 8 ? state.xRange : clampRange(
        sortedPair(valueAtFraction(point.x, drag.xRange), valueAtFraction(drag.start.x, drag.xRange)), extent,
      ),
      yRanges: dy < 8 ? state.yRanges : {
        ...state.yRanges,
        [plot.id]: clampRange(
          sortedPair(valueAtFraction(point.y, drag.yRange), valueAtFraction(drag.start.y, drag.yRange)), yExtent,
        ),
      },
    }));
  }

  function onKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === '0') {
      event.preventDefault();
      reset();
      return;
    }
    if (['+', '=', '-', '_'].includes(event.key)) {
      event.preventDefault();
      update((state) => zoomX(state, extent, event.key === '+' || event.key === '=' ? 0.72 : 1 / 0.72));
      return;
    }

    const horizontal = ['ArrowLeft', 'ArrowRight'].includes(event.key);
    const vertical = ['ArrowUp', 'ArrowDown'].includes(event.key);
    if (!horizontal && !vertical) return;
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1;
    const handle = cursorIndex(event.target);
    if (cursors && !event.shiftKey && (horizontal || handle !== null)) {
      event.preventDefault();
      update((state) => {
        if (!state.cursors) return state;
        const current = clampRange(state.xRange, extent);
        const index = handle ?? lastCursor.current;
        const next: Range = [...state.cursors];
        next[index] = clampValue(clampValue(next[index], current) + direction * span(current) / 100, current);
        return setCursors(state, extent, next);
      });
    } else if (horizontal) {
      event.preventDefault();
      update((state) => panX(state, extent, direction * span(clampRange(state.xRange, extent)) / 10));
    }
  }

  return (
    <div className="cln-scope__surface">
      <ChartCanvas plot={plot} preset={preset} xRange={xRange} yRange={yRange} />
      <div
        ref={interaction}
        className="cln-scope__layer"
        data-tool={tool}
        tabIndex={0}
        role="group"
        aria-label={plot.yLabel}
        aria-describedby={helpId}
        onPointerDown={startPointer}
        onPointerMove={movePointer}
        onPointerUp={(event) => endPointer(event)}
        onPointerCancel={(event) => endPointer(event, true)}
        onLostPointerCapture={(event) => endPointer(event, true)}
        onDoubleClick={reset}
        onKeyDown={onKeys}
      >
        {plot.empty && <p className="cln-scope__empty">{plot.empty}</p>}
        {selection && <div className="cln-scope__selection" aria-hidden="true" style={{
          left: Math.min(selection.start.x, selection.end.x) * 100 + '%',
          top: (1 - Math.max(selection.start.y, selection.end.y)) * 100 + '%',
          width: Math.abs(selection.end.x - selection.start.x) * 100 + '%',
          height: Math.abs(selection.end.y - selection.start.y) * 100 + '%',
        }} />}
        {cursors?.map((time, index) => {
          const name = index === 0 ? 'A' : 'B';
          const label = formatVi(time, 4) + ' giây';
          const inside = time >= xRange[0] && time <= xRange[1];
          return (
            <div key={name} className="cln-scope__cursor" data-index={index} data-inside={inside}
              style={{ left: clampValue(fractionAt(time, xRange), [0, 1]) * 100 + '%' }}>
              <div className="cln-scope__handle" role="slider" tabIndex={0} data-cursor={index}
                aria-label={'Con trỏ ' + name} aria-valuemin={extent[0]} aria-valuemax={extent[1]}
                aria-valuenow={time} aria-valuetext={label + (inside ? '' : ', ngoài vùng đang xem')}
                onFocus={() => { lastCursor.current = index === 0 ? 0 : 1; }}>
                {name}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
