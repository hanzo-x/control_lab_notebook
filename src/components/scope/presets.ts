import type { ChartPreset } from '@/components/scope/types';

export type StrokePattern = 'solid' | readonly number[];

export const RUN_PATTERNS: readonly StrokePattern[] = [
  'solid', [8, 4], [2, 3], [9, 3, 2, 3], [12, 4], [5, 3, 2, 3, 2, 3],
];

interface Preset {
  background: string;
  border: string;
  grid: string;
  showGrid: boolean;
  text: string;
  font: string;
  colors: readonly string[];
  reference: string;
  referencePattern: StrokePattern;
  lineWidth: number;
  lineStyleByRun: boolean;
  allTicks: boolean;
  legendSide: 'left' | 'right';
  legendBox: boolean;
  xLabel: string;
  band: string;
  accent: string;
  danger: string;
}

export const PRESETS: Record<ChartPreset, Preset> = {
  scope: {
    background: '#000000', border: '#8A8A8A', grid: '#3A3A3A', showGrid: true,
    text: '#D0D0D0', font: 'system-ui, sans-serif',
    colors: ['#FFD400', '#4FC3F7', '#FF66CC', '#66FF66', '#FFA040', '#B39DFF'],
    reference: '#FFFFFF', referencePattern: [2, 3], lineWidth: 2, lineStyleByRun: true,
    allTicks: false, legendSide: 'left', legendBox: false, xLabel: 'Thời gian (s)',
    band: 'rgba(79, 195, 247, 0.17)', accent: '#B3E5FC', danger: '#FF9292',
  },
  dark: {
    background: '#191919', border: '#474747', grid: '#303030', showGrid: true,
    text: '#9C9C9C', font: 'system-ui, sans-serif',
    colors: ['#338CED', '#E76624', '#00A888', '#D28E05', '#E24D8B', '#0AAC23'],
    reference: '#9C9C9C', referencePattern: [8, 4], lineWidth: 2, lineStyleByRun: true,
    allTicks: false, legendSide: 'left', legendBox: false, xLabel: 'Thời gian (s)',
    band: 'rgba(110, 153, 236, 0.20)', accent: '#BEDBFF', danger: '#FF9D9D',
  },
  report: {
    background: '#FFFFFF', border: '#000000', grid: '#E3E3E3', showGrid: false,
    text: '#000000', font: 'Arial, Helvetica, sans-serif',
    colors: ['#FF0000', '#0000FF', '#008000', '#FF00FF', '#FF8000', '#000000'],
    reference: '#0000FF', referencePattern: 'solid', lineWidth: 2.4, lineStyleByRun: false,
    allTicks: true, legendSide: 'right', legendBox: true, xLabel: 'Time (sec)',
    band: 'rgba(0, 77, 181, 0.12)', accent: '#0C4281', danger: '#B31412',
  },
};
