import { describe, expect, it } from 'vitest';
import { detectJoints, buildJointSeries } from '@/lib/csv/joints';
import { parseCsv } from '@/lib/csv/parse';
const pairs = ['Q1-DESIRED,Q1-MEASURED','q2_ref,q2_y','joint3_des,joint3_meas','Theta4_D,Theta4','q5_ref,q5_y','q6_ref,q6_y'];
const header = ['time', ...pairs].join(',');
function data(transform: (row: string[], i: number) => void = () => {}) {
  const rows = Array.from({ length: 20 }, (_, i) => {
    const row = [String(i / 10)];
    for (let j = 1; j <= 6; j++) row.push(String(i), String(i - j));
    transform(row, i);
    return row.join(',');
  });
  return parseCsv(header + '\n\n' + rows.join('\n'));
}
describe('CSV robot', () => {
  it('bốn kiểu tên, thứ tự số khớp, loại q7 và các chuỗi không khớp trọn tên', () => {
    const result = detectJoints([...header.split(',').reverse(), 'q7_ref', 'q7_y', 'badq5_ref']);
    expect(result.map(x => x.name)).toEqual(['q1','q2','q3','q4','q5','q6']);
    expect(result[3]).toEqual({ name: 'q4', ref: 'Theta4_D', y: 'Theta4' });
  });
  it('13 cột và sai số giải tích của 6 khớp', () => {
    const p = data(), built = buildJointSeries(p, detectJoints(p.header), 'time');
    expect(built.report.ok).toBe(true);
    built.joints.forEach((j, index) => expect(j.series.e).toEqual(Array(20).fill(index + 1)));
  });
  it('cùng bỏ một dòng hỏng ở khớp 6 và một thời điểm lặp', () => {
    const p = data((row, i) => { if (i === 8) row[12] = 'hỏng'; if (i === 13) row[0] = '1.2'; });
    const built = buildJointSeries(p, detectJoints(p.header), 'time');
    expect(built.report.rowsKept).toBe(18); expect(built.report.rowsDropped).toBe(2);
    expect(built.report.issues.find(x => x.code === 'NON_NUMERIC_CELL')?.rows).toEqual([11]);
    expect(built.report.issues.find(x => x.code === 'TIME_DUPLICATE')?.rows).toEqual([16]);
    for (const j of built.joints) expect(j.series.t).toEqual(built.joints[0].series.t);
    expect(p.data[0]).toHaveLength(20);
  });
  it('khớp thiếu một tín hiệu bắt buộc', () => {
    const p = data(); p.header[12] = 'missing';
    const built = buildJointSeries(p, detectJoints(p.header), 'time');
    expect(built.joints).toEqual([]); expect(built.report.issues.map(x => x.code)).toContain('MISSING_COLUMN');
  });
  it('hai cột cùng vai trò một khớp', () => {
    const p = data(); p.header[11] = 'q1_ref';
    const r = buildJointSeries(p, detectJoints(p.header), 'time');
    expect(r.report.issues.map(x => x.code)).toContain('AMBIGUOUS_COLUMN');
  });
  it('thiếu time, thứ tự thời gian sai', () => {
    const p = data((row, i) => { if (i === 7) row[0] = '0.1'; });
    for (const col of ['time', 'xyz']) expect(buildJointSeries(p, detectJoints(p.header), col).report.ok).toBe(false);
  });
});
