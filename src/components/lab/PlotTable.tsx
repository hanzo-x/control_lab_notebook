import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { formatVi } from '@/components/scope/format';
import { representativeRows } from '@/components/scope/tableData';

import { LAB_TEXT } from '@/components/lab/strings';

type Cell = string | number | null;

interface PlotTableProps {
  title: string;
  headings: string[];
  rows: Cell[][];
}

export function PlotTable({ title, headings, rows }: PlotTableProps) {
  const shown = representativeRows(rows);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">{LAB_TEXT.plots.table}</summary>
      <Table>
        <TableCaption>{title} · {shown.length}/{rows.length}</TableCaption>
        <TableHeader>
          <TableRow>{headings.map((heading) => <TableHead scope="col" key={heading}>{heading}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((row, i) => (
            <TableRow key={i}>
              {row.map((cell, j) => <TableCell key={j}>{typeof cell === 'number' ? formatVi(cell, 4) : cell ?? '—'}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </details>
  );
}
