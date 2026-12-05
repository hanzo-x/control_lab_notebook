import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { timeGrid, sineRef, expError, addNoise } from '@/lib/sim/generators';
import { toCsv } from '@/lib/csv/write';

const dir = join(process.cwd(), 'public', 'demo', 'class');
mkdirSync(dir, { recursive: true });
const t = timeGrid(0, 8, 0.05);
const ref = sineRef(0, 1, 4, t);
const lambdas = [0.90, 0.94, 0.98, 1.02, 0.18, 1.06, 1.10, 1.14];
for (const [index, lambda] of lambdas.entries()) {
  const group = index + 1;
  for (const run of [1, 2]) {
    const seed = 202600 + 10 * group + run;
    const err = addNoise(expError(0.35, lambda, t), 0.001, seed);
    const rows: Array<Array<number | string>> = t.map((x, i) => [x, ref[i], ref[i] - err[i]]);
    const excel = group === 7;
    if (excel) rows.splice(40, 0, [1.975, 0, 'mất mẫu']);
    const opts = excel ? { delimiter: ';', decimal: ',', bom: true } as const : {};
    const csv = toCsv(['time', 'ref', 'y'], rows, opts);
    writeFileSync(join(dir, 'G' + group + '_run' + run + '.csv'), csv);
  }
}
