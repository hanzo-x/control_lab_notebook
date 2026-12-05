'use server';

import { revalidatePath } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { getActor, requireUser } from '@/lib/dal';
import { getDb } from '@/lib/db';
import { can } from '@/lib/policy/can';
import { commentIdSchema, commentSchema, reviewRunSchema } from '@/lib/schemas';
import { previewRunSchema, runIdSchema, submitRunSchema, updateRunSchema } from '@/lib/schemas/runs';
import { analyzeUpload } from '@/lib/server/analyze';
import { readTaskSchema } from '@/lib/server/queries';
import { DENIED, fail, zodFail, type ActionResult } from '@/lib/server/result';
import type { PreviewData } from '@/lib/upload-types';

const MAX_RUNS_PER_AUTHOR_PER_TASK = 100;

export async function previewRunAction(input: unknown): Promise<ActionResult<PreviewData>> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = previewRunSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { taskId, groupId, text, mapping, timeScale } = parsed.data;
  if (!can(actor, 'run:create', { runGroupId: groupId })) return fail(DENIED.submitRun);

  const task = await getDb().labTask.findUnique({ where: { id: taskId }, select: { schema: true } });
  const schema = task ? readTaskSchema(task.schema) : null;
  if (!schema) return fail('Không tìm thấy bài thí nghiệm.');

  return { ok: true, data: analyzeUpload(text, schema, { mapping, timeScale }).preview };
}

export async function submitRunAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = submitRunSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { taskId, groupId, text, mapping, timeScale, label, tags, fileName } = parsed.data;
  if (!can(actor, 'run:create', { runGroupId: groupId })) return fail(DENIED.submitRun);

  const db = getDb();
  const task = await db.labTask.findUnique({ where: { id: taskId }, select: { id: true, mode: true, schema: true } });
  const schema = task ? readTaskSchema(task.schema) : null;
  if (!task || !schema) return fail('Không tìm thấy bài thí nghiệm.');

  const submitted = await db.run.count({ where: { labTaskId: taskId, authorId: user.id } });
  if (submitted >= MAX_RUNS_PER_AUTHOR_PER_TASK) return fail('Bạn đã nộp quá nhiều Run cho bài này. Hãy xóa bớt Run cũ trước khi nộp thêm.');

  const { stored } = analyzeUpload(text, schema, { mapping, timeScale, fileName });
  if (!stored) return fail('Chưa nộp được Run. Dữ liệu còn lỗi, hãy xem lại báo cáo chất lượng dữ liệu.');

  const run = await db.run.create({
    data: {
      label, mode: task.mode, status: 'PENDING', fullLength: stored.fullLength,
      series: stored.series as unknown as Prisma.InputJsonValue,
      metrics: stored.metrics as unknown as Prisma.InputJsonValue,
      quality: stored.quality as unknown as Prisma.InputJsonValue,
      params: stored.params as unknown as Prisma.InputJsonValue,
      labTaskId: taskId, groupId, authorId: user.id,
      tags: { create: tags.map((name) => ({ tag: { connectOrCreate: { where: { name }, create: { name } } } })) },
    },
    select: { id: true },
  });
  revalidatePath(`/tasks/${taskId}`);
  return { ok: true, data: run };
}

export async function reviewRunAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);
  if (!can(actor, 'run:review')) return fail(DENIED.reviewRun);

  const parsed = runIdSchema.extend(reviewRunSchema.shape).safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { runId, status, note } = parsed.data;

  const db = getDb();
  const run = await db.run.findUnique({ where: { id: runId }, select: { labTaskId: true } });
  if (!run) return fail('Không tìm thấy Run.');
  await db.run.updateMany({ where: { id: runId }, data: { status, reviewNote: note || null } });
  revalidatePath(`/runs/${runId}`);
  revalidatePath(`/tasks/${run.labTaskId}`);
  return { ok: true, data: undefined };
}

export async function deleteRunAction(input: unknown): Promise<ActionResult<{ taskId: string }>> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = runIdSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const db = getDb();
  const run = await db.run.findUnique({ where: { id: parsed.data.runId }, select: { groupId: true, authorId: true, labTaskId: true } });
  if (!run) return fail('Không tìm thấy Run.');
  if (!can(actor, 'run:delete', { runGroupId: run.groupId, authorId: run.authorId })) return fail(DENIED.deleteRun);

  const { count } = await db.run.deleteMany({
    where: {
      id: parsed.data.runId,
      ...(user.role === 'INSTRUCTOR' ? {} : { authorId: user.id, groupId: { in: actor.groupIds } }),
    },
  });
  if (!count) return fail(DENIED.deleteRun);
  revalidatePath(`/tasks/${run.labTaskId}`);
  return { ok: true, data: { taskId: run.labTaskId } };
}

export async function createCommentAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = runIdSchema.extend(commentSchema.shape).safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { runId, body, tAnchor } = parsed.data;

  const db = getDb();
  const run = await db.run.findUnique({ where: { id: runId }, select: { groupId: true } });
  if (!run) return fail('Không tìm thấy Run.');
  if (!can(actor, 'comment:create', { runGroupId: run.groupId })) return fail(DENIED.comment);

  await db.comment.create({ data: { runId, authorId: user.id, body, tAnchor: tAnchor ?? null } });
  revalidatePath(`/runs/${runId}`);
  return { ok: true, data: undefined };
}

export async function updateRunAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = updateRunSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { runId, label, tags } = parsed.data;

  const db = getDb();
  const run = await db.run.findUnique({ where: { id: runId }, select: { groupId: true, authorId: true, labTaskId: true } });
  if (!run) return fail('Không tìm thấy Run.');
  if (!can(actor, 'run:update', { runGroupId: run.groupId, authorId: run.authorId })) return fail(DENIED.editRun);

  try {
    await db.run.update({
      where: { id: runId, authorId: user.id, groupId: { in: actor.groupIds } },
      data: {
        label,
        tags: { deleteMany: {}, create: tags.map((name) => ({ tag: { connectOrCreate: { where: { name }, create: { name } } } })) },
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'P2025') return fail(DENIED.editRun);
    throw error;
  }
  revalidatePath(`/runs/${runId}`);
  revalidatePath(`/tasks/${run.labTaskId}`);
  return { ok: true, data: undefined };
}

export async function deleteCommentAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const actor = await getActor(user);

  const parsed = commentIdSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const db = getDb();
  const comment = await db.comment.findUnique({ where: { id: parsed.data.commentId }, select: { authorId: true, runId: true } });
  if (!comment) return fail('Không tìm thấy bình luận.');
  if (!can(actor, 'comment:delete', { authorId: comment.authorId })) return fail(DENIED.deleteComment);

  const { count } = await db.comment.deleteMany({
    where: { id: parsed.data.commentId, ...(user.role === 'INSTRUCTOR' ? {} : { authorId: user.id }) },
  });
  if (!count) return fail(DENIED.deleteComment);
  revalidatePath(`/runs/${comment.runId}`);
  return { ok: true, data: undefined };
}
