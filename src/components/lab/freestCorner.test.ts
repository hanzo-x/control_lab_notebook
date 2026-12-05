import { describe, expect, it } from 'vitest';

import { freestCorner } from '@/components/lab/freestCorner';

describe('freestCorner', () => {
  it('không có điểm nào thì giữ góc trên bên trái', () => {
    expect(freestCorner([], [-2, 0.1], [-3, 3], -2)).toBe('insideTopLeft');
  });

  it('cặp cực phức sát hai góc bên trái thì nhãn chuyển sang bên phải (gần trục ảo)', () => {
    const poles = [{ x: -1.99, y: 2.99 }, { x: -1.99, y: -2.99 }];
    expect(freestCorner(poles, [-2.11, 0.12], [-3.3, 3.3], -2.11)).toBe('insideTopRight');
  });

  it('cặp cực sát hai góc bên phải (gần trục ảo) thì nhãn chuyển sang bên trái', () => {
    const poles = [{ x: -0.05, y: 1 }, { x: -0.05, y: -1 }, { x: -10, y: 0 }];
    expect(freestCorner(poles, [-10.5, 0.5], [-1.1, 1.1], -10.5)).toBe('insideTopLeft');
  });

  it('một cực ở góc trên bên trái thì tránh góc đó và chọn góc xa nhất', () => {
    expect(freestCorner([{ x: -1.9, y: 2.9 }], [-2, 0.1], [-3, 3], -2)).toBe('insideBottomRight');
  });

  it('khung suy biến thì không bị lỗi', () => {
    expect(freestCorner([{ x: 0, y: 0 }], [0, 0], [0, 0], 0)).toBe('insideTopLeft');
  });
});
