'use server';

import { randomInt } from 'node:crypto';

import { revalidatePath } from 'next/cache';

import { getActor, requireUser } from '@/lib/dal';
import { getDb } from '@/lib/db';
import { can } from '@/lib/policy/can';
import { createGroupSchema, groupIdSchema, joinGroupSchema, renameGroupSchema } from '@/lib/schemas';
import { DENIED, fail, zodFail, type ActionResult } from '@/lib/server/result';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function newInviteCode(): string {
  return Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

export async function createGroupAction(input: unknown): Promise<ActionResult<{ id: string; code: string }>> {
  const user = await requireUser();
  const actor = await getActor(user);
  if (!can(actor, 'group:create')) return fail(DENIED.group);

  const parsed = createGroupSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const db = getDb();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newInviteCode();
    try {
      const group = await db.group.create({
        data: { name: parsed.data.name, code, members: { create: { userId: user.id } } },
        select: { id: true, code: true },
      });
      revalidatePath('/groups');
      return { ok: true, data: group };
    } catch (error) {
      if ((error as { code?: string }).code !== 'P2002') throw error;
    }
  }
  return fail('Chưa tạo được nhóm. Bạn hãy thử lại.');
}

export async function joinGroupAction(input: unknown): Promise<ActionResult<{ id: string; name: string }>> {
  const user = await requireUser();
  const actor = await getActor(user);
  if (!can(actor, 'group:join')) return fail(DENIED.group);

  const parsed = joinGroupSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const db = getDb();
  const group = await db.group.findUnique({
    where: { code: parsed.data.code.replace(/\s+/g, '').toUpperCase() },
    select: { id: true, name: true },
  });
  if (!group) return fail('Mã nhóm không đúng. Hãy hỏi lại bạn cùng nhóm.');

  await db.groupMember.upsert({
    where: { userId_groupId: { userId: user.id, groupId: group.id } },
    create: { userId: user.id, groupId: group.id },
    update: {},
  });
  revalidatePath('/groups');
  return { ok: true, data: group };
}

export async function renameGroupAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = renameGroupSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { groupId, name } = parsed.data;
  if (!can(actor, 'group:update', { runGroupId: groupId })) return fail(DENIED.groupMember);

  const { count } = await getDb().group.updateMany({ where: { id: groupId, members: { some: { userId: user.id } } }, data: { name } });
  if (!count) return fail(DENIED.groupMember);
  revalidatePath('/groups');
  return { ok: true, data: undefined };
}

export async function leaveGroupAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = groupIdSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { groupId } = parsed.data;
  if (!can(actor, 'group:leave', { runGroupId: groupId })) return fail(DENIED.groupMember);

  const { count } = await getDb().groupMember.deleteMany({ where: { groupId, userId: user.id } });
  if (!count) return fail(DENIED.groupMember);
  revalidatePath('/groups');
  revalidatePath('/tasks');
  return { ok: true, data: undefined };
}
