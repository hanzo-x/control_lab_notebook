import { describe, expect, it } from 'vitest';
import { paretoFront, rankRuns } from '@/lib/metrics/ranking';

describe('rankRuns', () => {
  it('xếp ba Run theo điểm có trọng số tính bằng tay', () => {
    const result = rankRuns(
      [
        { id: 'A', values: { rmse: 2, bandwidth: 40 } },
        { id: 'B', values: { rmse: 1, bandwidth: 20 } },
        { id: 'C', values: { rmse: null, bandwidth: 30 } },
      ],
      [{ key: 'rmse', weight: 2 }, { key: 'bandwidth', weight: 1, lowerIsBetter: false }],
    );

    expect(result.map(({ id, rank }) => [id, rank])).toEqual([['B', 1], ['A', 2], ['C', 3]]);
    [1 / 3, 2 / 3, 5 / 6].forEach((value, i) => expect(result[i].score).toBeCloseTo(value, 12));
  });

  it('xếp hòa theo id và xem giá trị thiếu là tệ nhất kể cả khi các giá trị còn lại bằng nhau', () => {
    const runs = [
      { id: 'b', values: { x: 3 } },
      { id: 'a', values: { x: 3 } },
      { id: 'c', values: { x: Infinity } },
    ];
    expect(rankRuns(runs, [{ key: 'x', weight: 1 }])).toEqual([
      { id: 'a', score: 0, rank: 1 },
      { id: 'b', score: 0, rank: 2 },
      { id: 'c', score: 1, rank: 3 },
    ]);
    expect(rankRuns(runs, []).map(({ score }) => score)).toEqual([0, 0, 0]);
  });
});

describe('paretoFront', () => {
  it('giữ các điểm đánh đổi giữa hai mục tiêu cần giảm', () => {
    const points = [
      { id: 'C', x: 3, y: 1 },
      { id: 'D', x: 2, y: 4 },
      { id: 'A', x: 1, y: 4 },
      { id: 'E', x: 4, y: 1 },
      { id: 'B', x: 2, y: 2 },
    ];
    expect(paretoFront(points)).toEqual(['C', 'A', 'B']);
  });

  it('giữ hai nghiệm trùng nhau khi cả hai đều thuộc biên', () => {
    expect(paretoFront([
      { id: 'A', x: 1, y: 1 },
      { id: 'B', x: 1, y: 1 },
      { id: 'C', x: 1, y: 2 },
      { id: 'D', x: NaN, y: 0 },
    ])).toEqual(['A', 'B']);
  });
});
