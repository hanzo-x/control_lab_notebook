export function fftReal(values: number[]): { re: Float64Array; im: Float64Array } {
  const n = values.length;
  if (n === 0 || (n & (n - 1)) !== 0) {
    throw new RangeError('FFT radix-2 cần số mẫu là lũy thừa của 2.');
  }
  const re = Float64Array.from(values);
  const im = new Float64Array(n);

  for (let i = 1, j = 0; i < n; i++) {
    let bit = n / 2;
    while ((j & bit) !== 0) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }

  for (let length = 2; length <= n; length *= 2) {
    const half = length / 2;
    const angle = -2 * Math.PI / length;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let start = 0; start < n; start += length) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < half; j++) {
        const left = start + j;
        const right = left + half;
        const rotRe = wRe * re[right] - wIm * im[right];
        const rotIm = wRe * im[right] + wIm * re[right];
        re[right] = re[left] - rotRe;
        im[right] = im[left] - rotIm;
        re[left] += rotRe;
        im[left] += rotIm;
        const nextRe = wRe * cos - wIm * sin;
        wIm = wRe * sin + wIm * cos;
        wRe = nextRe;
      }
    }
  }
  return { re, im };
}
