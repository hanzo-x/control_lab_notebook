import { describe, it, expect } from 'vitest';
import type { Actor, PolicyAction } from '@/lib/types';
import { can } from '@/lib/policy/can';
import { anonymizeForViewer } from '@/lib/policy/anonymize';

const student: Actor = { role: 'STUDENT', userId: 'user-own', groupIds: ['group-own'] };
const instructor: Actor = { role: 'INSTRUCTOR', userId: 'teacher-123', groupIds: [] };
const own = { runGroupId: 'group-own', authorId: 'user-own' };
const other = { runGroupId: 'group-xyz', authorId: 'user-xyz' };
const rows = [
  { groupId: 'group-zeta', groupName: 'Đội Zeta thật', authorId: 'user-zeta', authorName: 'Tác giả Zeta', rmse: 0.2 },
  { groupId: 'group-own', groupName: 'Đội mình', authorId: 'user-own', authorName: 'Tác giả mình', rmse: 0.1 },
  { groupId: 'group-alpha', groupName: 'Đội Alpha thật', authorId: 'user-alpha', authorName: 'Tác giả Alpha', rmse: 0.3 },
];
const table: Array<[PolicyAction, boolean, boolean, boolean]> = [
  ['task:create', false, false, true], ['task:update', false, false, true], ['task:delete', false, false, true],
  ['group:create', true, true, false], ['group:join', true, true, false],
  ['run:create', true, false, false], ['run:read', true, false, true], ['run:review', false, false, true],
  ['run:delete', true, false, true], ['comment:create', true, false, true],
  ['run:update', true, false, false], ['comment:delete', true, false, true],
  ['group:update', true, false, false], ['group:leave', true, false, false],
];
describe('can', () => {
  for (const [action, ownAllowed, otherAllowed, teacherAllowed] of table) {
    it(`${action}: đúng bảng quyền`, () => {
      expect(can(student, action, own)).toBe(ownAllowed);
      expect(can(student, action, other)).toBe(otherAllowed);
      expect(can(instructor, action)).toBe(teacherAllowed);
    });
  }
  it('không xóa Run của thành viên khác trong cùng nhóm', () => expect(can(student, 'run:delete', { ...own, authorId: 'someone-else' })).toBe(false));
  it('không sửa Run của thành viên khác trong cùng nhóm', () => expect(can(student, 'run:update', { ...own, authorId: 'someone-else' })).toBe(false));
  it('không xóa bình luận của người khác, kể cả trong nhóm của mình', () => expect(can(student, 'comment:delete', { runGroupId: 'group-own', authorId: 'someone-else' })).toBe(false));
  it('không tạo Run nếu thiếu ngữ cảnh', () => expect(can(student, 'run:create')).toBe(false));
});
describe('anonymizeForViewer', () => {
  it('giảng viên thấy nguyên dữ liệu', () => expect(anonymizeForViewer(rows, instructor)).toEqual(rows));
  it('sinh viên thấy nhóm mình và bí danh nhóm khác', () => {
    const result = anonymizeForViewer(rows, student);
    expect(result[0]).toEqual({ groupId: 'anon-B', groupName: 'Nhóm B', authorId: null, authorName: null, rmse: 0.2 });
    expect(result[1]).toEqual(rows[1]); expect(result[2].groupName).toBe('Nhóm A');
    const json = JSON.stringify(result);
    for (const row of [rows[0], rows[2]]) for (const secret of [row.groupId, row.groupName, row.authorId, row.authorName]) expect(json.includes(secret)).toBe(false);
  });
  it('bí danh ổn định khi đảo thứ tự cùng tập nhóm', () => expect(anonymizeForViewer([...rows].reverse(), student).reverse()).toEqual(anonymizeForViewer(rows, student)));
  it('không sửa dữ liệu nguồn', () => { const before = JSON.stringify(rows); anonymizeForViewer(rows, student); expect(JSON.stringify(rows)).toBe(before); });
  for (const leak of [rows[0].groupId, rows[0].groupName, rows[0].authorId, rows[0].authorName]) {
    it(`chặn rò rỉ ${leak}`, () => expect(() => anonymizeForViewer(rows.map(row => ({ ...row, unsafe: leak })), student)).toThrow());
  }
  it('chặn tên có nháy được escape trong JSON', () => {
    const row = { ...rows[0], groupName: 'Tên "bí mật"', unsafe: 'Tên "bí mật"' };
    expect(() => anonymizeForViewer([row], student)).toThrow();
  });
});

it('ID ngắn dùng được và bí danh không đụng ID thật', () => {
  const row = { groupId: 'anon-A', groupName: 'Tổ 9', authorId: 'a', authorName: 'An', rmse: 0.1 };
  expect(anonymizeForViewer([row], student)[0].groupId).toBe('anon-B');
});
it('chặn trường phụ lồng nhau trước khi chia sẻ', () => {
  expect(() => anonymizeForViewer(rows.map(row => ({ ...row, meta: { user: row.authorId } })), student)).toThrow();
});
it('tên khóa phụ cũng phải qua kiểm tra nhận dạng', () => {
  const row = { ...rows[0], ['note-' + rows[0].authorId]: 1 };
  expect(() => anonymizeForViewer([row], student)).toThrow();
});
