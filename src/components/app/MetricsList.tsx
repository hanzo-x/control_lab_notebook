import { formatVi } from '@/components/scope/format';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { metricDefs } from '@/lib/domain/metrics';
import type { AnalysisMode } from '@/lib/types';

interface Props {
  mode: AnalysisMode;
  yUnit?: string;
  metrics: Record<string, number | null>;
  caption: string;
  notes?: { code: string; message: string }[];
}

export function MetricsList({ mode, yUnit, metrics, caption, notes = [] }: Props) {
  const defs = metricDefs(mode, yUnit).filter((def) => def.key in metrics);
  return (
    <div className="space-y-2">
      <Table>
        <TableCaption>{caption}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Chỉ số</TableHead>
            <TableHead scope="col" className="text-end">Giá trị</TableHead>
            <TableHead scope="col">Ý nghĩa</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {defs.map((def) => {
            const value = metrics[def.key];
            return (
              <TableRow key={def.key}>
                <th scope="row" className="p-2 text-start font-medium">{def.label}</th>
                <TableCell className="num text-end">
                  {value === null || value === undefined
                    ? <span className="text-muted-foreground">Chưa tính được</span>
                    : <>{formatVi(value, def.digits)}{def.unit ? ` ${def.unit}` : ''}</>}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{def.help}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {notes.length > 0 && (
        <ul className="list-disc space-y-1 ps-5 text-sm text-muted-foreground">
          {notes.map((note) => <li key={note.code}>{note.message}</li>)}
        </ul>
      )}
    </div>
  );
}
