'use client';

import { useDeferredValue, useMemo } from 'react';

import { downloadBlob } from '@/components/scope/download';
import { formatVi } from '@/components/scope/format';
import type { PlotData } from '@/components/scope/plotModel';
import { COLUMN_NAMES, representativeRows, rowsToCsv, scopeRows } from '@/components/scope/tableData';
import type { Range, ViewerRun } from '@/components/scope/types';

interface TableProps {
  runs: ViewerRun[];
  plots: PlotData[];
  xRange: Range;
}

export function ScopeTable({ runs, plots, xRange }: TableProps) {
  const deferredRange = useDeferredValue(xRange);
  const data = useMemo(() => scopeRows(runs, plots, deferredRange), [runs, plots, deferredRange]);
  const rows = representativeRows(data.rows);

  function download() {
    const current = scopeRows(runs, plots, xRange);
    downloadBlob(new Blob([rowsToCsv(current)], { type: 'text/csv;charset=utf-8' }), 'cln-du-lieu-dang-xem.csv');
  }

  return (
    <div className="cln-scope__table-section">
      <button type="button" onClick={download} disabled={!rows.length}>Tải CSV của phần đang xem</button>
      <div className="cln-scope__table-scroll" role="region" aria-label="Bảng dữ liệu có thể cuộn" tabIndex={0}>
        <table>
          <caption>Dữ liệu đang xem · {rows.length}/{data.rows.length} hàng</caption>
          <thead>
            <tr>
              <th scope="col">Thời gian (s)</th>
              <th scope="col">Run</th>
              {data.columns.map((key) => <th scope="col" key={key}>{COLUMN_NAMES[key]}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, t, label, values }) => (
              <tr key={id}>
                <td>{formatVi(t, 5)}</td>
                <th scope="row">{label}</th>
                {data.columns.map((key) => <td key={key}>{formatVi(values[key] ?? NaN, 5)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>Chưa có mẫu trong khoảng thời gian này.</p>}
      </div>
    </div>
  );
}
