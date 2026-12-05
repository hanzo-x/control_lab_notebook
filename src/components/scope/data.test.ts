import { describe, expect, it } from 'vitest';

import { interpolateAt, overTolerancePoints, timeExtent, viewerRuns, type PlotPoint } from '@/components/scope/data';
import { makePlots } from '@/components/scope/plotModel';
import { representativeRows, rowsToCsv, scopeRows } from '@/components/scope/tableData';

describe('chart data', () => {
  it('interpolates by time and does not cross missing values or extrapolate', () => {
    const points: PlotPoint[] = [[0, 1], [2, 5], [4, null], [8, 9]];
    expect(interpolateAt(points, 0.5)).toBe(2);
    expect(interpolateAt(points, 3)).toBeNull();
    expect(interpolateAt(points, 10)).toBeNull();
  });

  it('colors only requested intervals, adding exact interpolated endpoints', () => {
    const points: PlotPoint[] = [[0, 0], [1, 2], [2, 0], [3, 4], [4, 0]];
    expect(overTolerancePoints(points, [[0.5, 1.5], [2.25, 3.75]])).toEqual([
      [0.5, 1], [1, 2], [1.5, 1], [2.25, null], [2.25, 1], [3, 4], [3.75, 1],
    ]);
  });

  it('uses the first six distinct valid Runs and starts the report axis at zero', () => {
    const runs = Array.from({ length: 7 }, (_, index) => ({
      id: String(index), label: 'Run ' + index, series: { t: [1, 4 + index] },
    }));
    const accepted = viewerRuns([{ id: 'bad', label: 'Bad', series: { t: [3, 2] } }, ...runs, runs[0]]);
    expect(accepted).toEqual(runs.slice(0, 6));
    expect(timeExtent(accepted, 'report')).toEqual([0, 9]);
    expect(timeExtent(accepted, 'scope')).toEqual([1, 9]);
  });

  it('samples table rows only, retaining the full time range and safe CSV labels', () => {
    const series = { t: [0, 1, 2], y: [1, 2, 3] };
    const runs = [{ id: 'a', label: '=Tên "A"', series }];
    const plots = makePlots({ panels: [{ id: 'p', yLabel: 'Vị trí', signals: ['y'] }] }, runs, new Set(), 'scope');
    const data = scopeRows(runs, plots, [1, 2]);
    expect(data.rows.map((row) => row.t)).toEqual([1, 2]);
    expect(rowsToCsv(data)).toContain('"\'=Tên ""A"""');
    expect(representativeRows(Array.from({ length: 201 }, (_, index) => index), 3)).toEqual([0, 100, 200]);
  });
});
