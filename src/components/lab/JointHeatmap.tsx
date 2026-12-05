import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { formatVi } from '@/components/scope/format';

import { LAB_TEXT } from '@/components/lab/strings';

interface HeatmapMetric { id: string; label: string }
interface HeatmapJoint {
  id: string;
  label: string;
  values: Partial<Record<string, number | null>>;
}

interface JointHeatmapProps {
  joints: readonly HeatmapJoint[];
  metrics: readonly HeatmapMetric[];
}

export function JointHeatmap({ joints, metrics }: JointHeatmapProps) {
  const text = LAB_TEXT.plots;
  const ranges = metrics.map(({ id }) => {
    const values = joints.map(({ values }) => values[id])
      .filter((value): value is number => value != null && Number.isFinite(value));
    return [Math.min(...values), Math.max(...values)] as const;
  });

  return (
    <Table>
      <TableCaption>{text.heatmap}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">{text.joint}</TableHead>
          {metrics.map(({ id, label }) => <TableHead key={id} scope="col">{label}</TableHead>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {joints.map((joint) => (
          <TableRow key={joint.id}>
            <th scope="row" className="p-2 text-start font-medium">{joint.label}</th>
            {metrics.map(({ id }, index) => {
              const value = joint.values[id];
              const valid = value != null && Number.isFinite(value);
              const [low, high] = ranges[index];
              const fraction = valid && high > low ? (value - low) / (high - low) : 0;
              return <TableCell key={id} className="font-semibold tabular-nums text-slate-950"
                style={{ backgroundColor: valid ? 'hsl(193 54% ' + (94 - fraction * 24) + '%)' : '#ffffff' }}>
                {valid ? formatVi(value, 3) : '—'}
              </TableCell>;
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
