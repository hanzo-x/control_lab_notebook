import type { LineSeriesOption, ScatterSeriesOption } from 'echarts/charts';
import type { GridComponentOption, LegendComponentOption } from 'echarts/components';
import type { ComposeOption } from 'echarts/core';

import type { PlotData } from '@/components/scope/plotModel';
import { PRESETS, type StrokePattern } from '@/components/scope/presets';
import type { ChartPreset, Range } from '@/components/scope/types';
import { horizontalInsets, PLOT_BOTTOM, PLOT_TOP } from '@/components/scope/engine/geometry';
import { annotationSeries } from '@/components/scope/engine/marks';

export type ChartOptions = ComposeOption<
  LineSeriesOption | ScatterSeriesOption | GridComponentOption | LegendComponentOption
>;

export interface ChartFrame {
  plot: PlotData;
  preset: ChartPreset;
  xRange: Range;
  yRange: Range;
  cursors?: Range | null;
}

const tickFormats = new Map<string, Intl.NumberFormat>();

function tickLabel(range: Range, preset: ChartPreset) {
  const delta = range[1] - range[0];
  const precision = Math.max(0, Math.min(12, 1 - Math.floor(Math.log10(delta / 5))));
  const locale = preset === 'report' ? 'en-US' : 'vi-VN';
  const key = locale + precision;
  const formatter = tickFormats.get(key) ?? new Intl.NumberFormat(locale, {
    useGrouping: false, maximumFractionDigits: precision,
  });
  tickFormats.set(key, formatter);
  return (value: number) => Math.abs(value) >= 100_000 || (delta < 1e-9 && value !== 0)
    ? value.toExponential(2) : formatter.format(Object.is(value, -0) ? 0 : value);
}

export function logTickLabel(preset: ChartPreset) {
  const locale = preset === 'report' ? 'en-US' : 'vi-VN';
  const formatter = new Intl.NumberFormat(locale, { useGrouping: false, maximumSignificantDigits: 3 });
  return (value: number) => (value >= 100_000 || (value > 0 && value < 1e-4) ? value.toExponential(2) : formatter.format(value));
}

export function axisOptions(frame: ChartFrame): Pick<ChartOptions, 'xAxis' | 'yAxis'> {
  const theme = PRESETS[frame.preset];
  const { xRange, yRange, plot } = frame;
  const common = {
    axisLine: { show: true, onZero: false, lineStyle: { color: theme.border } },
    axisTick: { show: true, inside: true, length: 5, lineStyle: { color: theme.text } },
    splitLine: { show: plot.showGrid ?? theme.showGrid, lineStyle: { color: theme.grid, width: 1 } },
    nameLocation: 'middle' as const,
    nameTextStyle: { color: theme.text, fontSize: 13, fontFamily: theme.font },
    silent: true,
  };
  const label = {
    color: theme.text, fontFamily: theme.font, fontSize: 11, hideOverlap: true, margin: 8,
  };
  const xAxis = {
    ...common, type: plot.xScale ?? 'value', min: xRange[0], max: xRange[1], logBase: 10,
    name: plot.xLabel, nameGap: 32, splitNumber: 5,
    axisLabel: { ...label, formatter: plot.xScale === 'log' ? logTickLabel(frame.preset) : tickLabel(xRange, frame.preset), showMinLabel: true, showMaxLabel: true },
  } as const;
  const yAxis = {
    ...common, type: plot.yScale ?? 'value', min: yRange[0], max: yRange[1], logBase: 10,
    name: plot.yLabel, nameGap: 54, splitNumber: 4,
    axisLabel: { ...label, formatter: plot.yScale === 'log' ? logTickLabel(frame.preset) : tickLabel(yRange, frame.preset) },
  } as const;
  const opposite = { name: '', axisLabel: { show: false }, splitLine: { show: false } };
  return {
    xAxis: theme.allTicks
      ? [xAxis, { ...xAxis, ...opposite, position: 'top' }]
      : xAxis,
    yAxis: theme.allTicks
      ? [yAxis, { ...yAxis, ...opposite, position: 'right' }]
      : yAxis,
  };
}

function lineType(dash: StrokePattern): 'solid' | number[] {
  return dash === 'solid' ? dash : [...dash];
}

function makeLines(plot: PlotData): LineSeriesOption[] {
  return plot.lines.map((line) => ({
    id: 'line:' + line.id, name: line.id, type: 'line', data: line.points,
    showSymbol: line.points.length === 1, symbolSize: 5,
    connectNulls: false, clip: true, silent: true, z: line.auxiliary ? 6 : 3,
    lineStyle: { color: line.stroke.color, width: line.stroke.width, type: lineType(line.stroke.dash) },
    itemStyle: { color: line.stroke.color },
    emphasis: { disabled: true },
  }));
}

function makeMarkers(plot: PlotData, preset: ChartPreset): ScatterSeriesOption[] {
  const theme = PRESETS[preset];
  const cross = 'path://M1 0L5 4L9 0L10 1L6 5L10 9L9 10L5 6L1 10L0 9L4 5L0 1Z';
  return (plot.markers ?? []).map((group) => ({
    id: 'marker:' + group.id, name: group.id, type: 'scatter', z: 6,
    silent: !group.points.some((point) => point.id !== undefined),
    data: group.points.map((point) => [point.x, point.y]),
    symbol: group.symbol === 'cross' ? cross : group.symbol === 'ring' ? 'emptyCircle' : group.symbol,
    symbolSize: group.symbol === 'diamond' ? 11 : 9,
    itemStyle: {
      color: group.color,
      ...(group.symbol === 'ring' ? { borderColor: group.color, borderWidth: 2 } : {}),
    },
    label: {
      show: group.points.some((point) => Boolean(point.label)), color: theme.text,
      fontFamily: theme.font, fontSize: 11, position: 'top',
      formatter: ({ dataIndex }) => group.points[dataIndex]?.label ?? '',
    },
    labelLayout: { hideOverlap: true },
    emphasis: { disabled: !group.points.some((point) => point.id !== undefined) },
  }));
}

function exportLegend(frame: ChartFrame, width: number): LegendComponentOption | undefined {
  const theme = PRESETS[frame.preset];
  const labels = new Map<string, string>();
  const drawn = new Set<string>();
  const runs = new Set(frame.plot.lines.flatMap((line) => line.runId === undefined ? [] : [line.runId]));
  const ordered = runs.size > 1
    ? [...frame.plot.lines].sort((a, b) => Number(a.signal === 'ref') - Number(b.signal === 'ref'))
    : frame.plot.lines;
  for (const line of ordered) {
    if (line.runId && runs.size > 1) {
      if (drawn.has(line.runId)) continue;
      drawn.add(line.runId);
    }
    labels.set(line.id, runs.size > 1 && line.signal ? line.label.slice(line.label.indexOf(' · ') + 3) : line.label);
  }
  for (const group of frame.plot.markers ?? []) {
    if (group.points.length) labels.set(group.id, group.label);
  }
  if (!labels.size) return undefined;

  const insets = horizontalInsets(width);
  return {
    top: PLOT_TOP + 5,
    ...(theme.legendSide === 'right' ? { right: insets.right + 6 } : { left: insets.left + 6 }),
    width: Math.max(45, width - insets.left - insets.right - 24),
    selectedMode: false, orient: 'horizontal', padding: theme.legendBox ? 5 : 1,
    backgroundColor: theme.background, borderColor: theme.border, borderWidth: theme.legendBox ? 1 : 0,
    itemWidth: 19, itemHeight: 9, itemGap: 9,
    textStyle: {
      color: theme.text, fontSize: 11, fontFamily: theme.font, overflow: 'truncate',
      width: Math.min(145, Math.max(30, width / 4)),
    },
    data: [...labels.keys()], formatter: (name) => labels.get(name) ?? name,
  };
}

export function chartOptions(frame: ChartFrame, width: number, forExport = false): ChartOptions {
  const { plot, preset } = frame;
  const theme = PRESETS[preset];
  const marks = annotationSeries(frame);
  return {
    animation: false,
    backgroundColor: theme.background,
    textStyle: { color: theme.text, fontFamily: theme.font, fontSize: 12 },
    grid: {
      ...horizontalInsets(width), top: PLOT_TOP, bottom: PLOT_BOTTOM,
      show: true, borderColor: theme.border, borderWidth: 1,
      outerBoundsMode: 'none',
    },
    ...axisOptions(frame),
    series: [...makeLines(plot), ...makeMarkers(plot, preset), ...(marks ? [marks] : [])],
    legend: forExport ? exportLegend(frame, width) : undefined,
  };
}
