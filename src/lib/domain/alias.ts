import { anonymizeForViewer } from '@/lib/policy/anonymize';
import type { Actor } from '@/lib/types';

export interface GroupAlias {
  groupId: string;
  groupName: string;
  revealed: boolean;
}

export function aliasMap(groups: { id: string; name: string }[], actor: Actor): Map<string, GroupAlias> {
  const rows = groups.map((g) => ({ groupId: g.id, groupName: g.name, authorId: '', authorName: '' }));
  const anonymous = anonymizeForViewer(rows, actor);
  const own = new Set(actor.groupIds);
  return new Map(groups.map((g, i) => [g.id, {
    groupId: anonymous[i].groupId,
    groupName: anonymous[i].groupName,
    revealed: actor.role === 'INSTRUCTOR' || own.has(g.id),
  }]));
}

export function runDisplayLabel(alias: GroupAlias, ownLabel: string, indexInGroup: number): string {
  return alias.revealed ? ownLabel : `${alias.groupName} · Run ${indexInGroup + 1}`;
}
