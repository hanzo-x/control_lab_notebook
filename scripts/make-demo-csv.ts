import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { timeGrid, secondOrderStep, sineRef, expError, addNoise } from '@/lib/sim/generators';
import { toCsv } from '@/lib/csv/write';

const t = timeGrid(0, 5, 0.05);
const wn = Math.sqrt(13), zeta = 2 / wn;
const y = secondOrderStep(zeta, wn, t, 1);
const ref = sineRef(0, 1, 4, t);
const err = addNoise(expError(0.2, 1, t), 0.001, 12345);
const rows = t.map((x, i) => [x, 1, y[i]]);
const dir = join(process.cwd(), 'public', 'demo');
mkdirSync(dir, { recursive: true });
function csv(name: string, columns: string[], data: Array<Array<number | string>>, excel = false): void {
  const opts = excel ? { delimiter: ';', decimal: ',', bom: true } as const : {};
  writeFileSync(join(dir, name + '.csv'), toCsv(columns, data, opts));
}
const header = ['time', 'ref', 'y'];
csv('step_ok_comma', header, rows);
csv('tracking_vi_excel', ['Thời gian (s)', 'q1-desired', 'q1-measured'], t.map((x, i) => [x, ref[i], ref[i] - err[i]]), true);
csv('time_in_ms', ['Time (ms)', 'ref', 'y'], rows.map(([x, r, v]) => [x * 1000, r, v]));
const dirty: Array<Array<number | string>> = rows.map(row => [...row]);
dirty[5][2] = 'lỗi';
dirty.splice(8, 0, [], [0.375, 1]);
csv('dirty_rows', header, dirty);
csv('missing_column', ['time', 'ref'], rows.map(row => row.slice(0, 2)));
const backwards = rows.map(row => [...row]);
backwards[20][0] = 0.1;
csv('time_backwards', header, backwards);
const duplicate = rows.map(row => [...row]);
duplicate[20][0] = duplicate[19][0];
csv('duplicate_time', header, duplicate);
csv('flatline', header, rows.map(([x]) => [x, 1, 0.5]));
