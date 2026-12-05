import { describe, expect, it } from 'vitest';

import { chartOptions, logTickLabel } from '@/components/scope/engine/options';
import type { PlotData } from '@/components/scope/plotModel';

describe('logTickLabel', () => {
  it('giữ ba chữ số có nghĩa nên các luỹ thừa của 10 nhỏ hơn 1 không bị làm tròn thành 0', () => {
    const label = logTickLabel('report');
    expect([0.01, 0.1, 1, 10, 100, 1000].map(label)).toEqual(['0.01', '0.1', '1', '10', '100', '1000']);
    expect(label(0.0359)).toBe('0.0359');
    expect(label(358.9)).toBe('359');
  });

  it('giao diện tiếng Việt dùng dấu phẩy thập phân', () => {
    expect(logTickLabel('scope')([0.1, 0.0359].at(0)!)).toMatch(/^0[,.]1$/);
  });

  it('số rất lớn hoặc rất nhỏ chuyển sang ký hiệu khoa học', () => {
    const label = logTickLabel('report');
    expect(label(100_000)).toBe('1.00e+5');
    expect(label(0.00001)).toBe('1.00e-5');
  });
});

describe('chartOptions', () => {
  const plot: PlotData = {
    id: 'p', xLabel: 'x', yLabel: 'y', lines: [], marks: [],
    markers: [{
      id: 'g', label: 'Run', color: '#000000', symbol: 'circle',
      points: [{ x: 1, y: 1, id: 'a', label: 'A' }, { x: 1, y: 1, id: 'b', label: 'B' }],
    }],
  };

  it('ẩn nhãn của các chấm bị đè lên nhau để không thành một mảng chữ khó đọc', () => {
    const options = chartOptions({ plot, preset: 'report', xRange: [0, 2], yRange: [0, 2] }, 800);
    const series = options.series as unknown as { type: string; labelLayout?: { hideOverlap?: boolean } }[];
    const scatter = series.filter((item) => item.type === 'scatter');
    expect(scatter).toHaveLength(1);
    expect(scatter[0].labelLayout?.hideOverlap).toBe(true);
  });
});
