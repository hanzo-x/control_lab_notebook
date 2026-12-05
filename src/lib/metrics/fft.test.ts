import { describe, expect, it } from 'vitest';
import { fftReal } from '@/lib/metrics/fft';

describe('fftReal', () => {
  it('khớp các hệ số phổ của DC, cos và sin, đồng thời thỏa định lý Parseval', () => {
    const n = 1024;
    const signal = Array.from({ length: n }, (_, i) =>
      2 + 3 * Math.cos(2 * Math.PI * 7 * i / n) + 0.25 * Math.sin(2 * Math.PI * 31 * i / n),
    );
    const { re, im } = fftReal(signal);
    expect(re[0]).toBeCloseTo(2 * n, 9);
    expect(re[7]).toBeCloseTo(3 * n / 2, 9);
    expect(im[31]).toBeCloseTo(-0.25 * n / 2, 9);
    expect(im[n - 31]).toBeCloseTo(0.25 * n / 2, 9);

    const timeEnergy = signal.reduce((sum, x) => sum + x ** 2, 0);
    const freqEnergy = re.reduce((sum, x, i) => sum + x ** 2 + im[i] ** 2, 0) / n;
    expect(timeEnergy).toBeCloseTo(n * (2 ** 2 + (3 ** 2 + 0.25 ** 2) / 2), 8);
    expect(freqEnergy).toBeCloseTo(timeEnergy, 8);
  });

  it('xử lý FFT một điểm và phát hiện kích thước sai', () => {
    expect(Array.from(fftReal([2]).re)).toEqual([2]);
    expect(() => fftReal([1, 2, 3])).toThrow(RangeError);
  });
});
