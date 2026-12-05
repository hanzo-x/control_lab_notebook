import type { RunStatusValue } from '@/lib/domain/status';
import { flagOutliers } from '@/lib/stats/outliers';

export interface RunStatInput {
  groupId: string;
  status: RunStatusValue;
  primary: number | null;
}

export interface GroupStat {
  groupId: string;
  runs: number;
  counted: number;
  value: number | null;
  score: number | null;
  outlier: boolean;
  pending: number;
  approved: number;
  flagged: number;
  status: RunStatusValue;
}

export function summarizeGroups(
  runs: RunStatInput[],
  options: { minCount?: number; threshold?: number } = {},
): { groups: GroupStat[]; enoughData: boolean } {
  const order: string[] = [];
  const byGroup = new Map<string, RunStatInput[]>();
  for (const run of runs) {
    if (!byGroup.has(run.groupId)) { byGroup.set(run.groupId, []); order.push(run.groupId); }
    byGroup.get(run.groupId)!.push(run);
  }

  const groups: GroupStat[] = order.map((groupId) => {
    const list = byGroup.get(groupId)!;
    const used = list.filter((r) => r.status !== 'FLAGGED' && r.primary !== null && Number.isFinite(r.primary));
    const value = used.length ? used.reduce((sum, r) => sum + r.primary!, 0) / used.length : null;
    const pending = list.filter((r) => r.status === 'PENDING').length;
    const approved = list.filter((r) => r.status === 'APPROVED').length;
    const flagged = list.filter((r) => r.status === 'FLAGGED').length;
    return {
      groupId, runs: list.length, counted: used.length, value, score: null, outlier: false,
      pending, approved, flagged,
      status: flagged ? 'FLAGGED' : pending ? 'PENDING' : 'APPROVED',
    };
  });

  const { results, enoughData } = flagOutliers(
    groups.filter((g) => g.value !== null).map((g) => ({ id: g.groupId, value: g.value! })),
    options,
  );
  const byId = new Map(results.map((r) => [r.id, r]));
  for (const g of groups) {
    const r = byId.get(g.groupId);
    if (r && enoughData) { g.score = r.score; g.outlier = r.flagged; }
  }
  return { groups, enoughData };
}
