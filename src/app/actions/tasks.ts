'use server';

import { revalidatePath } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { getActor, requireUser } from '@/lib/dal';
import { getDb } from '@/lib/db';
import { can } from '@/lib/policy/can';
import { createTaskSchema, updateTaskSchema } from '@/lib/schemas';
import { taskIdSchema } from '@/lib/schemas/runs';
import { DENIED, fail, zodFail, type ActionResult } from '@/lib/server/result';

export async function createTaskAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const actor = await getActor(user);
  if (!can(actor, 'task:create')) return fail(DENIED.createTask);

  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const { title, description, mode, schema } = parsed.data;
  const task = await getDb().labTask.create({
    data: { title, description: description || null, mode, schema: schema as unknown as Prisma.InputJsonValue, createdById: user.id },
    select: { id: true },
  });
  revalidatePath('/tasks');
  return { ok: true, data: { id: task.id } };
}

export async function deleteTaskAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);
  if (!can(actor, 'task:delete')) return fail(DENIED.editTask);

  const parsed = taskIdSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const { count } = await getDb().labTask.deleteMany({ where: { id: parsed.data.taskId } });
  if (!count) return fail('Không tìm thấy bài thí nghiệm.');
  revalidatePath('/tasks');
  return { ok: true, data: undefined };
}

export async function updateTaskAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);
  if (!can(actor, 'task:update')) return fail(DENIED.editTask);

  const parsed = updateTaskSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const { taskId, title, description } = parsed.data;
  const { count } = await getDb().labTask.updateMany({ where: { id: taskId }, data: { title, description: description || null } });
  if (!count) return fail('Không tìm thấy bài thí nghiệm.');
  revalidatePath('/tasks');
  revalidatePath(`/tasks/${taskId}`);
  return { ok: true, data: undefined };
}
