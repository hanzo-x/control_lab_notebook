import type {
  ColumnMapping, ControlMetrics, MetricNote, QualityReport, Series, SpectrumMetrics, StepMetrics, TrackingMetrics,
} from '@/lib/types';

export interface PreviewData {
  ok: boolean;
  report: QualityReport;
  header: string[];
  suggestedMapping: ColumnMapping;
  mapping: ColumnMapping;
  preview: null | {
    fullLength: number;
    series: Series;
    step: StepMetrics | null;
    tracking: TrackingMetrics | null;
    control: ControlMetrics | null;
    spectrum: SpectrumMetrics | null;
    metrics: Record<string, number | null>;
    notes: MetricNote[];
  };
}

export interface StoredRun {
  series: Series;
  fullLength: number;
  metrics: {
    step: StepMetrics | null;
    tracking: TrackingMetrics | null;
    control: ControlMetrics | null;
    spectrum: SpectrumMetrics | null;
  };
  quality: QualityReport;
  params: { mapping: ColumnMapping; timeScale: number; fileName?: string };
}
