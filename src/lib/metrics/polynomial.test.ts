import { describe, expect, it } from 'vitest';
import { cleanPolynomial, polynomialRoots } from '@/lib/metrics/polynomial';

describe('cleanPolynomial', () => {
  it('bỏ hệ số 0 đầu và nhận biết hệ số không hợp lệ', () => {
    expect(cleanPolynomial([0, 0, 1, 0])).toEqual([1, 0]);
    expect(cleanPolynomial([0, 0])).toEqual([0]);
    expect(cleanPolynomial([NaN, 1])).toBeNull();
  });
});

describe('polynomialRoots', () => {
  it('tìm ba nghiệm thực của (s+1)(s+2)(s+3)', () => {
    const roots = polynomialRoots([1, 6, 11, 6]);
    expect(roots).toHaveLength(3);
    [-3, -2, -1].forEach((value, i) => {
      expect(roots?.[i].re).toBeCloseTo(value, 10);
      expect(roots?.[i].im).toBeCloseTo(0, 10);
    });
  });

  it('tìm hai cặp liên hợp, nghiệm bội và nghiệm đúng tại 0', () => {
    const roots = polynomialRoots([1, 6, 15, 18, 10]);
    expect(roots).toHaveLength(4);
    [-2, -2, -1, -1].forEach((value, i) => {
      expect(roots?.[i].re).toBeCloseTo(value, 10);
      expect(Math.abs(roots?.[i].im ?? Infinity)).toBeCloseTo(1, 10);
    });
    expect((roots ?? []).filter(({ im }) => im < 0)).toHaveLength(2);

    const repeated = polynomialRoots([1, 3, 3, 1]);
    expect(repeated).toHaveLength(3);
    for (const { re, im } of repeated ?? []) {
      expect(Math.hypot(re + 1, im)).toBeLessThan(1e-4);
    }
    expect(polynomialRoots([1, 0, 0, 0])).toEqual(Array.from({ length: 3 }, () => ({ re: 0, im: 0 })));
  });

  it('tính nghiệm bậc hai cách nhau rất xa và cặp ảo từ hệ số khác thang', () => {
    const real = polynomialRoots([1, -1e200, 1]);
    expect(real?.[0].re).toBe(1e-200);
    expect(real?.[1].re).toBe(1e200);

    const imaginary = polynomialRoots([1e-200, 0, 1e200]);
    expect((imaginary?.[0].im ?? 0) / -1e200).toBeCloseTo(1, 12);
    expect((imaginary?.[1].im ?? 0) / 1e200).toBeCloseTo(1, 12);
  });
});
