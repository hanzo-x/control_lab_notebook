import { z } from 'zod';

import type { Prisma } from '@/generated/prisma/client';
import { getActor, type SessionUser } from '@/lib/dal';
import { getDb } from '@/lib/db';
import { aliasMap, runDisplayLabel, type GroupAlias } from '@/lib/domain/alias';
import { summarizeGroups, type GroupStat } from '@/lib/domain/classStats';
import { flattenMetrics, metricNotes, primaryMetric, primaryValue, secondaryMetric } from '@/lib/domain/metrics';
import type { RunStatusValue } from '@/lib/domain/status';
import { can } from '@/lib/policy/can';
import { taskSchema } from '@/lib/schemas';
import type {
  Actor, AnalysisMode, MetricNote, QualityReport, Series, StepMetrics, TaskSchema, TrackingMetrics,
} from '@/lib/types';

const seriesSchema = z.object({
  t: z.array(z.number()),
  ref: z.array(z.number()).optional(),
  y: z.array(z.number()).optional(),
  u: z.array(z.number()).optional(),
  e: z.array(z.number()).optional(),
});

export function readSeries(json: unknown): Series | null {
  const parsed = seriesSchema.safeParse(json);
  if (!parsed.success) return null;
  const { t, ...signals } = parsed.data;
  if (t.length < 2) return null;
  for (const values of Object.values(signals)) if (values && values.length !== t.length) return null;
  return parsed.data;
}

export function readTaskSchema(json: unknown): TaskSchema | null {
  const parsed = taskSchema.safeParse(json);
  return parsed.success ? (parsed.data as TaskSchema) : null;
}

function yUnitOf(schema: TaskSchema | null): string | undefined {
  return schema?.columns.find((c) => c.role === 'y')?.unit;
}

export interface TaskListItem {
  id: string;
  title: string;
  description: string | null;
  mode: AnalysisMode;
  createdAt: string;
  runCount: number;
  groupCount: number;
}

export async function listTasks(): Promise<TaskListItem[]> {
  const db = getDb();
  const [tasks, pairs] = await Promise.all([
    db.labTask.findMany({ orderBy: { createdAt: 'desc' }, include: { _count: { select: { runs: true } } } }),
    db.run.groupBy({ by: ['labTaskId', 'groupId'] }),
  ]);
  const groupCount = new Map<string, number>();
  for (const pair of pairs) groupCount.set(pair.labTaskId, (groupCount.get(pair.labTaskId) ?? 0) + 1);
  return tasks.map((task) => ({
    id: task.id,
    title: task.title,
    description: task.description,
    mode: task.mode,
    createdAt: task.createdAt.toISOString(),
    runCount: task._count.runs,
    groupCount: groupCount.get(task.id) ?? 0,
  }));
}

const runLite = {
  id: true, label: true, status: true, reviewNote: true, createdAt: true, fullLength: true, metrics: true,
  groupId: true, authorId: true,
  group: { select: { id: true, name: true } },
  author: { select: { id: true, name: true } },
  tags: { select: { tag: { select: { name: true } } } },
} satisfies Prisma.RunSelect;

type RunLite = Prisma.RunGetPayload<{ select: typeof runLite }>;

interface TaskContext {
  task: { id: string; title: string; description: string | null; mode: AnalysisMode; createdAt: Date; schema: TaskSchema | null };
  actor: Actor;
  runs: RunLite[];
  aliases: Map<string, GroupAlias>;
  stats: Map<string, GroupStat>;
  enoughData: boolean;
  indexInGroup: Map<string, number>;
}

async function loadTaskContext(taskId: string, user: SessionUser): Promise<TaskContext | null> {
  const db = getDb();
  const task = await db.labTask.findUnique({ where: { id: taskId } });
  if (!task) return null;
  const actor = await getActor(user);
  const runs = await db.run.findMany({ where: { labTaskId: taskId }, select: runLite, orderBy: { createdAt: 'asc' } });

  const groups = new Map<string, string>();
  for (const run of runs) groups.set(run.group.id, run.group.name);
  const aliases = aliasMap([...groups].map(([id, name]) => ({ id, name })), actor);

  const { groups: groupStats, enoughData } = summarizeGroups(runs.map((run) => ({
    groupId: run.groupId, status: run.status, primary: primaryValue(task.mode, run.metrics),
  })));

  const counters = new Map<string, number>();
  const indexInGroup = new Map<string, number>();
  for (const run of runs) {
    const n = counters.get(run.groupId) ?? 0;
    indexInGroup.set(run.id, n);
    counters.set(run.groupId, n + 1);
  }

  return {
    task: { id: task.id, title: task.title, description: task.description, mode: task.mode, createdAt: task.createdAt, schema: readTaskSchema(task.schema) },
    actor, runs, aliases, enoughData, indexInGroup,
    stats: new Map(groupStats.map((g) => [g.groupId, g])),
  };
}

function viewOf(ctx: TaskContext, run: RunLite) {
  const alias = ctx.aliases.get(run.groupId)!;
  const label = runDisplayLabel(alias, run.label, ctx.indexInGroup.get(run.id) ?? 0);
  return {
    alias,
    label,
    fullLabel: alias.revealed ? `${alias.groupName} · ${label}` : label,
    own: ctx.actor.groupIds.includes(run.groupId),
  };
}

export interface GroupRowDto {
  key: string;
  name: string;
  revealed: boolean;
  own: boolean;
  runs: number;
  counted: number;
  value: number | null;
  score: number | null;
  outlier: boolean;
  status: RunStatusValue;
}

export interface RunListItem {
  id: string;
  label: string;
  groupKey: string;
  groupName: string;
  revealed: boolean;
  own: boolean;
  authorName: string | null;
  status: RunStatusValue;
  createdAt: string;
  primary: number | null;
  secondary: number | null;
  tags: string[];
  groupOutlier: boolean;
}

export interface TaskOverview {
  task: { id: string; title: string; description: string | null; mode: AnalysisMode; createdAt: string; schema: TaskSchema | null; createdByName?: string };
  primary: { key: string; label: string; unit?: string };
  secondary: { key: string; label: string; unit?: string };
  groups: GroupRowDto[];
  enoughData: boolean;
  runs: RunListItem[];
  myGroups: { id: string; name: string }[];
}

export async function getTaskOverview(taskId: string, user: SessionUser): Promise<TaskOverview | null> {
  const ctx = await loadTaskContext(taskId, user);
  if (!ctx) return null;
  const { task, actor } = ctx;

  const groups: GroupRowDto[] = [...ctx.stats.values()].map((stat) => {
    const alias = ctx.aliases.get(stat.groupId)!;
    return {
      key: alias.groupId, name: alias.groupName, revealed: alias.revealed, own: actor.groupIds.includes(stat.groupId),
      runs: stat.runs, counted: stat.counted, value: stat.value, score: stat.score, outlier: stat.outlier, status: stat.status,
    };
  }).sort((a, b) => Number(b.own) - Number(a.own) || a.name.localeCompare(b.name, 'vi'));

  const second = secondaryMetric(task.mode);
  const runs: RunListItem[] = ctx.runs.map((run) => {
    const { alias, label, own } = viewOf(ctx, run);
    return {
      id: run.id, label, groupKey: alias.groupId, groupName: alias.groupName, revealed: alias.revealed, own,
      authorName: alias.revealed ? run.author.name : null,
      status: run.status, createdAt: run.createdAt.toISOString(),
      primary: primaryValue(task.mode, run.metrics),
      secondary: flattenMetrics(run.metrics)[second.key] ?? null,
      tags: alias.revealed ? run.tags.map((t) => t.tag.name) : [],
      groupOutlier: ctx.stats.get(run.groupId)?.outlier ?? false,
    };
  });

  const myGroups = actor.groupIds.length
    ? await getDb().group.findMany({ where: { id: { in: actor.groupIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' } })
    : [];

  return {
    task: { ...task, createdAt: task.createdAt.toISOString() },
    primary: primaryMetric(task.mode), secondary: second,
    groups, enoughData: ctx.enoughData, runs, myGroups,
  };
}

export interface CommentDto {
  id: string;
  body: string;
  tAnchor: number | null;
  createdAt: string;
  authorName: string;
  authorRole: 'STUDENT' | 'INSTRUCTOR';
  mine: boolean;
  canDelete: boolean;
}

export interface RunDetail {
  id: string;
  label: string;
  mode: AnalysisMode;
  status: RunStatusValue;
  reviewNote: string | null;
  createdAt: string;
  fullLength: number;
  taskId: string;
  taskTitle: string;
  groupName: string;
  revealed: boolean;
  authorName: string | null;
  tags: string[];
  yUnit: string | undefined;
  series: Series;
  step: StepMetrics | null;
  tracking: TrackingMetrics | null;
  metrics: Record<string, number | null>;
  notes: MetricNote[];
  quality: QualityReport | null;
  comments: CommentDto[];
  groupOutlier: boolean;
  groupScore: number | null;
  permissions: { review: boolean; delete: boolean; comment: boolean; update: boolean };
}

function readObject<T>(json: unknown, key: string): T | null {
  if (!json || typeof json !== 'object') return null;
  const value = (json as Record<string, unknown>)[key];
  return value && typeof value === 'object' ? (value as T) : null;
}

export async function getRunDetail(runId: string, user: SessionUser): Promise<RunDetail | null> {
  const db = getDb();
  const head = await db.run.findUnique({ where: { id: runId }, select: { labTaskId: true } });
  if (!head) return null;
  const ctx = await loadTaskContext(head.labTaskId, user);
  const lite = ctx?.runs.find((r) => r.id === runId);
  if (!ctx || !lite) return null;

  const full = await db.run.findUnique({ where: { id: runId }, select: { series: true, quality: true } });
  const series = readSeries(full?.series);
  if (!series) return null;

  const { alias, label } = viewOf(ctx, lite);
  const { actor } = ctx;
  const revealed = alias.revealed;

  let comments: CommentDto[] = [];
  if (revealed) {
    const rows = await db.comment.findMany({
      where: { runId }, orderBy: { createdAt: 'asc' },
      select: { id: true, body: true, tAnchor: true, createdAt: true, authorId: true, author: { select: { name: true, role: true } } },
    });
    comments = rows.map((c) => ({
      id: c.id, body: c.body, tAnchor: c.tAnchor, createdAt: c.createdAt.toISOString(),
      authorName: c.author.name, authorRole: c.author.role, mine: c.authorId === actor.userId,
      canDelete: can(actor, 'comment:delete', { authorId: c.authorId }),
    }));
  }

  const stat = ctx.stats.get(lite.groupId);
  return {
    id: lite.id, label, mode: ctx.task.mode, status: lite.status,
    reviewNote: revealed ? lite.reviewNote : null,
    createdAt: lite.createdAt.toISOString(), fullLength: lite.fullLength,
    taskId: ctx.task.id, taskTitle: ctx.task.title,
    groupName: alias.groupName, revealed, authorName: revealed ? lite.author.name : null,
    tags: revealed ? lite.tags.map((t) => t.tag.name) : [],
    yUnit: yUnitOf(ctx.task.schema),
    series,
    step: readObject<StepMetrics>(lite.metrics, 'step'),
    tracking: readObject<TrackingMetrics>(lite.metrics, 'tracking'),
    metrics: flattenMetrics(lite.metrics),
    notes: metricNotes(lite.metrics),
    quality: revealed ? (full?.quality as unknown as QualityReport | null) : null,
    comments,
    groupOutlier: stat?.outlier ?? false,
    groupScore: stat?.score ?? null,
    permissions: {
      review: can(actor, 'run:review'),
      delete: can(actor, 'run:delete', { runGroupId: lite.groupId, authorId: lite.authorId }),
      comment: can(actor, 'comment:create', { runGroupId: lite.groupId }),
      update: can(actor, 'run:update', { runGroupId: lite.groupId, authorId: lite.authorId }),
    },
  };
}

export interface ComparedRun {
  id: string;
  label: string;
  groupName: string;
  revealed: boolean;
  status: RunStatusValue;
  series: Series;
  step: StepMetrics | null;
  tracking: TrackingMetrics | null;
  metrics: Record<string, number | null>;
  groupOutlier: boolean;
}

export interface Comparison {
  task: { id: string; title: string; mode: AnalysisMode };
  yUnit: string | undefined;
  available: { id: string; label: string }[];
  runs: ComparedRun[];
}

export async function getComparison(taskId: string, runIds: string[], user: SessionUser): Promise<Comparison | null> {
  const ctx = await loadTaskContext(taskId, user);
  if (!ctx) return null;
  const chosen = runIds
    .map((id) => ctx.runs.find((r) => r.id === id))
    .filter((r): r is RunLite => !!r);
  const seriesRows = chosen.length
    ? await getDb().run.findMany({ where: { id: { in: chosen.map((r) => r.id) } }, select: { id: true, series: true } })
    : [];
  const seriesById = new Map(seriesRows.map((r) => [r.id, readSeries(r.series)]));

  const runs: ComparedRun[] = [];
  for (const lite of chosen) {
    const series = seriesById.get(lite.id);
    if (!series) continue;
    const { alias, fullLabel } = viewOf(ctx, lite);
    runs.push({
      id: lite.id, label: fullLabel, groupName: alias.groupName, revealed: alias.revealed, status: lite.status, series,
      step: readObject<StepMetrics>(lite.metrics, 'step'),
      tracking: readObject<TrackingMetrics>(lite.metrics, 'tracking'),
      metrics: flattenMetrics(lite.metrics),
      groupOutlier: ctx.stats.get(lite.groupId)?.outlier ?? false,
    });
  }
  return {
    task: { id: ctx.task.id, title: ctx.task.title, mode: ctx.task.mode },
    yUnit: yUnitOf(ctx.task.schema),
    available: ctx.runs.map((r) => ({ id: r.id, label: viewOf(ctx, r).fullLabel })),
    runs,
  };
}

export interface MetricsExportRow {
  group: string;
  run: string;
  status: RunStatusValue;
  groupOutlier: boolean;
  metrics: Record<string, number | null>;
}

export async function getTaskMetricsExport(
  taskId: string, user: SessionUser,
): Promise<{ title: string; mode: AnalysisMode; yUnit: string | undefined; rows: MetricsExportRow[] } | null> {
  const ctx = await loadTaskContext(taskId, user);
  if (!ctx) return null;
  return {
    title: ctx.task.title, mode: ctx.task.mode, yUnit: yUnitOf(ctx.task.schema),
    rows: ctx.runs.map((run) => {
      const { alias, label } = viewOf(ctx, run);
      return {
        group: alias.groupName, run: label, status: run.status,
        groupOutlier: ctx.stats.get(run.groupId)?.outlier ?? false,
        metrics: flattenMetrics(run.metrics),
      };
    }),
  };
}

export interface GroupListItem {
  id: string;
  name: string;
  code: string;
  members: { id: string; name: string }[];
  runCount: number;
  mine: boolean;
}

export async function listGroupsFor(user: SessionUser): Promise<GroupListItem[]> {
  const db = getDb();
  const actor = await getActor(user);
  const where: Prisma.GroupWhereInput = user.role === 'INSTRUCTOR' ? {} : { id: { in: actor.groupIds } };
  const groups = await db.group.findMany({
    where, orderBy: { createdAt: 'desc' },
    select: {
      id: true, name: true, code: true,
      members: { select: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
      _count: { select: { runs: true } },
    },
  });
  return groups.map((g) => ({
    id: g.id, name: g.name, code: g.code,
    members: g.members.map((m) => m.user),
    runCount: g._count.runs,
    mine: actor.groupIds.includes(g.id),
  }));
}

export interface ActivityRun {
  id: string;
  label: string;
  taskId: string;
  taskTitle: string;
  groupName: string;
  status: RunStatusValue;
  createdAt: string;
}

export type Dashboard =
  | { kind: 'instructor'; pending: number; flagged: number; items: ActivityRun[] }
  | { kind: 'student'; total: number; items: ActivityRun[] };

const activitySelect = {
  id: true, label: true, status: true, createdAt: true,
  labTask: { select: { id: true, title: true } },
  group: { select: { name: true } },
} satisfies Prisma.RunSelect;

function toActivity(run: Prisma.RunGetPayload<{ select: typeof activitySelect }>): ActivityRun {
  return {
    id: run.id, label: run.label, taskId: run.labTask.id, taskTitle: run.labTask.title,
    groupName: run.group.name, status: run.status, createdAt: run.createdAt.toISOString(),
  };
}

export async function getDashboard(user: SessionUser): Promise<Dashboard> {
  const db = getDb();
  if (user.role === 'INSTRUCTOR') {
    const [pending, flagged, rows] = await Promise.all([
      db.run.count({ where: { status: 'PENDING' } }),
      db.run.count({ where: { status: 'FLAGGED' } }),
      db.run.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'asc' }, take: 5, select: activitySelect }),
    ]);
    return { kind: 'instructor', pending, flagged, items: rows.map(toActivity) };
  }
  const [total, rows] = await Promise.all([
    db.run.count({ where: { authorId: user.id } }),
    db.run.findMany({ where: { authorId: user.id }, orderBy: { createdAt: 'desc' }, take: 5, select: activitySelect }),
  ]);
  return { kind: 'student', total, items: rows.map(toActivity) };
}
