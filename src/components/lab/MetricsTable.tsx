import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { formatVi } from '@/components/scope/format';

import { LAB_TEXT } from '@/components/lab/strings';

interface MetricColumn { id: string; label: string }

export interface MetricRow {
  id: string;
  label: string;
  unit?: string;
  values: Partial<Record<string, number | null>>;
  better?: 'lower' | 'higher';
  digits?: number;
}

export interface MetricFlag {
  rowId: string;
  columnId: string;
  reason: string;
}

interface MetricsTableProps {
  columns: MetricColumn[];
  rows: MetricRow[];
  flags?: MetricFlag[];
}

function bestValue(row: MetricRow, columns: MetricColumn[]): number | null {
  if (!row.better) return null;
  const known = columns.map(({ id }) => row.values[id])
    .filter((value): value is number => value != null && Number.isFinite(value));
  const min = Math.min(...known);
  const max = Math.max(...known);
  if (known.length < 2 || min === max) return null;
  return row.better === 'lower' ? min : max;
}

export function MetricsTable({ columns, rows, flags }: MetricsTableProps) {
  const text = LAB_TEXT.metrics;
  return (
    <Table>
      <TableCaption>{text.caption}</TableCaption>
      <TableHeader>
        <TableRow><TableHead scope="col">{text.heading}</TableHead>
          {columns.map((column) => <TableHead key={column.id} scope="col">{column.label}</TableHead>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const best = bestValue(row, columns);
          return (
            <TableRow key={row.id}>
              <th scope="row" className="p-2 text-start font-medium">{row.label}{row.unit && ' (' + row.unit + ')'}</th>
              {columns.map((column) => {
                const flag = flags?.find((item) => item.rowId === row.id && item.columnId === column.id);
                const value = row.values[column.id];
                return (
                  <TableCell key={column.id} className="align-top">
                    <span className="tabular-nums">{value == null ? '—' : formatVi(value, row.digits ?? 3)}</span>
                    {best !== null && best === value &&
                      <span className="block font-medium text-emerald-900 dark:text-emerald-200"><span aria-hidden="true">✓ </span>{text.better}</span>}
                    {flag && <span className="block whitespace-normal font-medium text-amber-900 dark:text-amber-200">
                      <span aria-hidden="true">⚠ </span>{text.flagged} · {flag.reason}
                    </span>}
                  </TableCell>
                );
              })}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
