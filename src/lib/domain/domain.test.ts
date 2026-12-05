import { describe, expect, it } from 'vitest';

import { aliasMap, runDisplayLabel } from '@/lib/domain/alias';
import { summarizeGroups, type RunStatInput } from '@/lib/domain/classStats';
import { flattenMetrics, metricDefs, metricNotes, primaryMetric, primaryValue } from '@/lib/domain/metrics';
import type { Actor } from '@/lib/types';

const run = (groupId: string, primary: number | null, status: RunStatInput['status'] = 'APPROVED'): RunStatInput => ({ groupId, primary, status });

describe('summarizeGroups', () => {
  it('mỗi nhóm đóng góp trung bình chỉ số chính của các Run, chỉ nhóm lệch xa bị gắn cờ', () => {
    const values = [0.09, 0.091, 0.088, 0.087, 0.2, 0.085, 0.084, 0.082];
    const runs = values.flatMap((v, i) => [run('G' + (i + 1), v - 0.001), run('G' + (i + 1), v + 0.001)]);
    const { groups, enoughData } = summarizeGroups(runs);
    expect(enoughData).toBe(true);
    expect(groups.filter((g) => g.outlier).map((g) => g.groupId)).toEqual(['G5']);
    expect(groups[0].value).toBeCloseTo(0.09, 10);
    expect(groups[0].runs).toBe(2);
  });

  it('Run bị giảng viên đánh dấu Nghi ngờ hoặc chưa tính được không vào giá trị nhóm', () => {
    const { groups } = summarizeGroups([run('A', 1), run('A', 100, 'FLAGGED'), run('A', null), run('B', 2, 'PENDING')]);
    const a = groups.find((g) => g.groupId === 'A')!;
    expect(a.value).toBe(1);
    expect(a.counted).toBe(1);
    expect(a.runs).toBe(3);
    expect(a.status).toBe('FLAGGED');
    expect(groups.find((g) => g.groupId === 'B')!.status).toBe('PENDING');
  });

  it('chưa đủ 5 nhóm thì không gắn cờ ai', () => {
    const { groups, enoughData } = summarizeGroups([run('A', 1), run('B', 1.1), run('C', 50)]);
    expect(enoughData).toBe(false);
    expect(groups.every((g) => !g.outlier && g.score === null)).toBe(true);
  });

  it('nhóm chỉ có Run chưa tính được có value null và không làm hỏng phép so sánh', () => {
    const runs = ['A', 'B', 'C', 'D', 'E'].map((g, i) => run(g, 1 + i * 0.01)).concat([run('F', null)]);
    const { groups } = summarizeGroups(runs);
    expect(groups.find((g) => g.groupId === 'F')!.value).toBeNull();
  });
});

describe('aliasMap', () => {
  const groups = [{ id: 'g-b', name: 'Cơ điện tử 02' }, { id: 'g-a', name: 'Tự động hóa 01' }, { id: 'g-c', name: 'Robot 03' }];
  const student: Actor = { userId: 'u1', role: 'STUDENT', groupIds: ['g-a'] };

  it('sinh viên thấy tên thật của nhóm mình và bí danh của nhóm khác', () => {
    const map = aliasMap(groups, student);
    expect(map.get('g-a')).toEqual({ groupId: 'g-a', groupName: 'Tự động hóa 01', revealed: true });
    const others = [map.get('g-b')!, map.get('g-c')!];
    expect(others.every((a) => !a.revealed && /^Nhóm [A-Z]$/.test(a.groupName))).toBe(true);
    expect(new Set(others.map((a) => a.groupName)).size).toBe(2);
    expect(JSON.stringify([...map.values()])).not.toContain('Robot 03');
    expect(JSON.stringify([...map.values()])).not.toContain('Cơ điện tử 02');
  });

  it('giảng viên thấy tên thật tất cả nhóm', () => {
    const map = aliasMap(groups, { userId: 'i', role: 'INSTRUCTOR', groupIds: [] });
    expect(map.get('g-c')).toEqual({ groupId: 'g-c', groupName: 'Robot 03', revealed: true });
  });

  it('nhãn Run của nhóm khác không lộ nhãn tự gõ', () => {
    const map = aliasMap(groups, student);
    expect(runDisplayLabel(map.get('g-a')!, 'PID lần 1', 0)).toBe('PID lần 1');
    const label = runDisplayLabel(map.get('g-b')!, 'Nhóm Minh thử PID', 1);
    expect(label).toMatch(/^Nhóm [A-Z] · Run 2$/);
    expect(label).not.toContain('Minh');
  });

  it('cùng một tập nhóm luôn cho cùng một bí danh', () => {
    expect(aliasMap(groups, student)).toEqual(aliasMap([...groups].reverse(), student));
  });
});

describe('metrics', () => {
  const stored = {
    step: { overshootPct: 12.5, riseTime: 0.3, settlingTime: null, iae: 1, notes: [{ code: 'X', message: 'Ghi chú' }] },
    tracking: null,
    control: { chatteringIndex: 0.2, energy: 5 },
    spectrum: { dominantFreqHz: 2, sampleRateHz: 20 },
  };

  it('gộp các nhóm chỉ số thành bảng phẳng, giữ null và bỏ giá trị lạ', () => {
    const flat = flattenMetrics({ ...stored, control: { chatteringIndex: Infinity, energy: 'x' } });
    expect(flat.overshootPct).toBe(12.5);
    expect(flat.settlingTime).toBeNull();
    expect('chatteringIndex' in flat).toBe(false);
    expect('energy' in flat).toBe(false);
  });

  it('chỉ số chính theo chế độ', () => {
    expect(primaryMetric('STEP').key).toBe('overshootPct');
    expect(primaryMetric('TRACKING').key).toBe('rmse');
    expect(primaryValue('STEP', stored)).toBe(12.5);
    expect(primaryValue('TRACKING', stored)).toBeNull();
    expect(primaryValue('STEP', null)).toBeNull();
  });

  it('ghi chú và định nghĩa chỉ số', () => {
    expect(metricNotes(stored)).toEqual([{ code: 'X', message: 'Ghi chú' }]);
    expect(metricNotes({ tracking: { notes: 'sai' } })).toEqual([]);
    const keys = metricDefs('TRACKING').map((d) => d.key);
    expect(keys[0]).toBe('rmse');
    expect(new Set(keys).size).toBe(keys.length);
    expect(metricDefs('STEP', 'rad/s').find((d) => d.key === 'steadyStateError')?.unit).toBe('rad/s');
  });
});
