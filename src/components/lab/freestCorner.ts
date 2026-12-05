export type Corner = 'insideTopLeft' | 'insideTopRight' | 'insideBottomLeft' | 'insideBottomRight';

interface Point { x: number; y: number }

export function freestCorner(points: readonly Point[], xRange: readonly [number, number], yRange: readonly [number, number], xFrom: number): Corner {
  if (points.length === 0) return 'insideTopLeft';
  const width = xRange[1] - xRange[0];
  const height = yRange[1] - yRange[0];
  if (!(width > 0) || !(height > 0)) return 'insideTopLeft';
  const norm = (x: number, y: number) => ({ nx: (x - xRange[0]) / width, ny: (y - yRange[0]) / height });
  const corners: [Corner, number, number][] = [
    ['insideTopLeft', xFrom, yRange[1]], ['insideTopRight', 0, yRange[1]],
    ['insideBottomLeft', xFrom, yRange[0]], ['insideBottomRight', 0, yRange[0]],
  ];
  let best: Corner = 'insideTopLeft';
  let bestDistance = -1;
  for (const [corner, cx, cy] of corners) {
    const c = norm(cx, cy);
    const nearest = Math.min(...points.map((p) => {
      const q = norm(p.x, p.y);
      return Math.hypot(q.nx - c.nx, q.ny - c.ny);
    }));
    if (nearest > bestDistance + 1e-12) {
      bestDistance = nearest;
      best = corner;
    }
  }
  return best;
}
