import { z } from 'zod';

import { resetView } from '@/components/scope/viewState';
import type { ChartPreset, Range, ViewState } from '@/components/scope/types';

export interface ShareViewState {
  runIds: string[];
  preset: ChartPreset;
  viewState: ViewState;
}

const presetSchema = z.enum(['scope', 'dark', 'report']);
const idSchema = z.string().min(1).max(120).refine((text) => text.trim().length > 0);
const pairSchema = z.tuple([z.number().finite(), z.number().finite()]);
const rangeSchema = pairSchema.refine(([start, end]) => end > start && Number.isFinite(end - start));
const rangeMapSchema = z.record(idSchema, rangeSchema.nullable());
const MAX_QUERY_FIELD_LENGTH = 8192;

function readJson(raw: string | null): unknown {
  if (!raw || raw.length > MAX_QUERY_FIELD_LENGTH) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

export function encodeViewState(input: ShareViewState): string {
  const params = new URLSearchParams();
  for (const id of [...new Set(input.runIds)].slice(0, 6)) params.append('run', id);
  params.set('preset', input.preset);
  if (input.viewState.xRange) params.set('x', JSON.stringify(input.viewState.xRange));
  if (Object.keys(input.viewState.yRanges).length) params.set('y', JSON.stringify(input.viewState.yRanges));
  if (input.viewState.cursors) params.set('cursors', JSON.stringify(input.viewState.cursors));
  return params.toString();
}

export function decodeViewState(params: URLSearchParams): ShareViewState {
  const defaults = resetView();
  const preset = presetSchema.safeParse(params.get('preset'));
  const x = rangeSchema.safeParse(readJson(params.get('x')));
  const y = rangeMapSchema.safeParse(readJson(params.get('y')));
  const cursors = pairSchema.safeParse(readJson(params.get('cursors')));
  const yRanges: Record<string, Range | null> = y.success && Object.keys(y.data).length <= 64
    ? y.data : defaults.yRanges;

  return {
    runIds: [...new Set(params.getAll('run').filter((id) => idSchema.safeParse(id).success))].slice(0, 6),
    preset: preset.success ? preset.data : 'scope',
    viewState: {
      xRange: x.success ? x.data : defaults.xRange,
      yRanges,
      cursors: cursors.success ? cursors.data : defaults.cursors,
    },
  };
}
