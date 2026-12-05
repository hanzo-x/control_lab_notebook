import { interpolateAt } from '@/components/scope/data';
import { formatVi } from '@/components/scope/format';
import type { PlotLine } from '@/components/scope/plotModel';
import type { Range } from '@/components/scope/types';

export function CursorReadout({ lines, cursors }: { lines: PlotLine[]; cursors: Range }) {
  const [a, b] = cursors;
  return (
    <div className="cln-scope__readout" aria-label="Giá trị hai con trỏ">
      <p>A = {formatVi(a, 4)} s · B = {formatVi(b, 4)} s · Δt = {formatVi(b - a, 4)} s</p>
      {lines.filter((line) => !line.auxiliary).map((line) => {
        const first = interpolateAt(line.points, a);
        const second = interpolateAt(line.points, b);
        const delta = first === null || second === null ? NaN : second - first;
        return <span key={line.id}>{line.label} Δy = {formatVi(delta, 4)}</span>;
      })}
    </div>
  );
}
