import type { AnalysisMode } from '@/lib/types';
import type { PanelSpec } from '@/components/scope/types';

export function defaultPanels(mode: AnalysisMode): PanelSpec[] {
  return [
    { id: 'response', signals: ['ref', 'y'], yLabel: 'Đáp ứng' },
    mode === 'STEP'
      ? { id: 'control', signals: ['u'], yLabel: 'Tín hiệu điều khiển' }
      : { id: 'error', signals: ['e'], yLabel: 'Sai số bám (rad)' },
  ];
}
