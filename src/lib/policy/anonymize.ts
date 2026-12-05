import type { Actor } from '@/lib/types';

type Identity = { groupId: string; groupName: string; authorId: string; authorName: string };
type Anonymous<T> = Omit<T, keyof Identity> & {
  groupId: string; groupName: string; authorId: string | null; authorName: string | null;
};
const identityKeys = new Set(['groupId', 'groupName', 'authorId', 'authorName']);

function letters(index: number): string {
  let n = index + 1, label = '';
  while (n > 0) {
    n--;
    label = String.fromCharCode(65 + n % 26) + label;
    n = Math.floor(n / 26);
  }
  return label;
}

export function anonymizeForViewer<T extends Identity>(rows: T[], actor: Actor): Anonymous<T>[] {
  if (actor.role === 'INSTRUCTOR') return rows.map(row => ({ ...row }));
  if (actor.role !== 'STUDENT') throw new Error('Vai trò không được phép xem dữ liệu.');
  const own = new Set(actor.groupIds);
  const others = rows.filter(row => !own.has(row.groupId));
  if (!others.length) return rows.map(row => ({ ...row }));
  const groupIds = [...new Set(others.map(row => row.groupId))].sort();
  const allIds = new Set(rows.map(row => row.groupId));
  const identities = new Set(others.flatMap(row => [row.groupId, row.groupName, row.authorId, row.authorName]).filter(Boolean));
  const aliases = new Map<string, { groupId: string; groupName: string }>();
  let index = 0;
  for (const id of groupIds) {
    let label = letters(index++);
    while (allIds.has('anon-' + label)) label = letters(index++);
    aliases.set(id, { groupId: 'anon-' + label, groupName: 'Nhóm ' + label });
  }
  return rows.map(row => {
    for (const [key, value] of Object.entries(row)) {
      if (identityKeys.has(key)) continue;
      if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) {
        throw new Error('Hãy chọn các trường so sánh đơn giản trước khi chia sẻ.');
      }
      for (const secret of identities) {
        if (key.includes(secret) || (typeof value === 'string' && value.includes(secret))) {
          throw new Error('Có thông tin nhận dạng trong trường phụ. Hãy bỏ trường này khỏi bảng so sánh.');
        }
      }
    }
    const alias = aliases.get(row.groupId);
    return alias ? { ...row, ...alias, authorId: null, authorName: null } : { ...row };
  });
}
