import type { LineSeriesOption } from 'echarts/charts';

import { PRESETS } from '@/components/scope/presets';
import type { ChartFrame } from '@/components/scope/engine/options';

type MarkArea = NonNullable<LineSeriesOption['markArea']>;
type MarkLine = NonNullable<LineSeriesOption['markLine']>;
type MarkPoint = NonNullable<LineSeriesOption['markPoint']>;

export function annotationSeries(frame: ChartFrame): LineSeriesOption | null {
  const { plot, preset, cursors } = frame;
  const theme = PRESETS[preset];
  const areas: NonNullable<MarkArea['data']> = [];
  const lines: NonNullable<MarkLine['data']> = [];
  const points: NonNullable<MarkPoint['data']> = [];
  const text = {
    color: theme.text, fontFamily: theme.font, fontSize: 11, backgroundColor: theme.background,
    padding: 2,
  };

  for (const mark of plot.marks) {
    const label = { show: !!mark.label, formatter: () => mark.label ?? '' };
    if (mark.kind === 'hband' && mark.from !== undefined && mark.to !== undefined &&
      Number.isFinite(mark.from) && Number.isFinite(mark.to) && mark.from < mark.to) {
      areas.push([{ yAxis: mark.from, label }, { yAxis: mark.to }]);
    } else if ((mark.kind === 'hline' || mark.kind === 'vline') &&
      mark.at !== undefined && Number.isFinite(mark.at)) {
      lines.push(mark.kind === 'hline'
        ? { yAxis: mark.at, label: { ...label, position: 'insideStartTop' } }
        : { xAxis: mark.at, label: { ...label, position: 'insideEndTop' } });
    } else if (mark.kind === 'point' && mark.t !== undefined && mark.y !== undefined &&
      Number.isFinite(mark.t) && Number.isFinite(mark.y)) {
      points.push({ name: mark.label ?? '', coord: [mark.t, mark.y], label });
    }
  }

  if (plot.shadeX && plot.shadeX.from < plot.shadeX.to &&
    Number.isFinite(plot.shadeX.to - plot.shadeX.from)) {
    const { from, to, label, labelPosition } = plot.shadeX;
    areas.push([{ xAxis: from, name: label, label: { show: true, position: labelPosition ?? 'insideTopLeft' } }, { xAxis: to }]);
  }

  cursors?.forEach((at, index) => {
    if (Number.isFinite(at) && at >= frame.xRange[0] && at <= frame.xRange[1]) {
      lines.push({
        xAxis: at,
        label: { show: true, formatter: () => index === 0 ? 'A' : 'B', position: 'insideEndTop' },
        lineStyle: { type: index === 0 ? 'solid' : 'dashed' },
      });
    }
  });
  if (!areas.length && !lines.length && !points.length) return null;

  return {
    id: 'plot-annotations', type: 'line', data: [], silent: true, z: 4,
    markArea: {
      silent: true, z: 1, itemStyle: { color: theme.band },
      label: { ...text, show: false, position: 'insideTopLeft' }, data: areas,
    },
    markLine: {
      silent: true, symbol: 'none', lineStyle: { width: 1, color: theme.accent, type: 'dashed' },
      label: { ...text, show: false }, data: lines,
    },
    markPoint: {
      silent: true, symbol: 'circle', symbolSize: 8, itemStyle: { color: theme.accent },
      label: { ...text, show: false, position: 'top', distance: 4 }, data: points,
    },
  };
}
