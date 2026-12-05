import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Prisma } from '@/generated/prisma/client';
import { createAuth } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { analyzeUpload } from '@/lib/server/analyze';
import type { ColumnMapping, TaskSchema } from '@/lib/types';

try {
  process.loadEnvFile('.env');
} catch {
}

const PASSWORD = process.env.SEED_PASSWORD ?? 'Demo@12345';
const INSTRUCTOR = { name: 'Giảng viên Demo', email: 'giangvien@example.com' };
const GROUPS = [
  'Cánh tay 6 bậc', 'Robot Delta', 'Xe tự cân bằng', 'Quadcopter',
  'Tay máy SCARA', 'Băng tải thông minh', 'Xe dò line', 'Bàn xoay hai trục',
];

const TRACKING_SCHEMA: TaskSchema = {
  mode: 'TRACKING',
  columns: [
    { role: 'time', required: true, unit: 's' },
    { role: 'ref', required: true, unit: 'rad' },
    { role: 'y', required: true, unit: 'rad' },
    { role: 'u', required: false },
  ],
};
const STEP_SCHEMA: TaskSchema = {
  mode: 'STEP',
  columns: [
    { role: 'time', required: true, unit: 's' },
    { role: 'ref', required: true },
    { role: 'y', required: true },
    { role: 'u', required: false },
  ],
};

const db = getDb();
const auth = createAuth({ withNextCookies: false });
const demoFile = (...parts: string[]) => readFileSync(join(process.cwd(), 'public', 'demo', ...parts), 'utf8');

async function ensureUser(name: string, email: string, role: 'STUDENT' | 'INSTRUCTOR') {
  let user = await db.user.findUnique({ where: { email } });
  if (!user) {
    await auth.api.signUpEmail({ body: { name, email, password: PASSWORD } });
    user = await db.user.findUniqueOrThrow({ where: { email } });
    console.log(`  + tài khoản ${email}`);
  }
  if (user.role !== role) user = await db.user.update({ where: { id: user.id }, data: { role } });
  return user;
}

interface RunSeed {
  taskId: string;
  groupId: string;
  authorId: string;
  label: string;
  file: string;
  csv: string;
  schema: TaskSchema;
  tags?: string[];
  status?: 'PENDING' | 'APPROVED' | 'FLAGGED';
  reviewNote?: string;
  mapping?: ColumnMapping;
  timeScale?: number;
}

async function ensureRun(seed: RunSeed): Promise<'created' | 'exists' | 'skipped'> {
  const existing = await db.run.findFirst({ where: { labTaskId: seed.taskId, groupId: seed.groupId, label: seed.label }, select: { id: true } });
  if (existing) return 'exists';

  const { stored } = analyzeUpload(seed.csv, seed.schema, { mapping: seed.mapping, timeScale: seed.timeScale, fileName: seed.file });
  if (!stored) {
    console.warn(`  ! bỏ qua ${seed.file}: dữ liệu chưa dùng được`);
    return 'skipped';
  }
  await db.run.create({
    data: {
      label: seed.label, mode: seed.schema.mode, status: seed.status ?? 'PENDING', reviewNote: seed.reviewNote ?? null,
      fullLength: stored.fullLength,
      series: stored.series as unknown as Prisma.InputJsonValue,
      metrics: stored.metrics as unknown as Prisma.InputJsonValue,
      quality: stored.quality as unknown as Prisma.InputJsonValue,
      params: stored.params as unknown as Prisma.InputJsonValue,
      labTaskId: seed.taskId, groupId: seed.groupId, authorId: seed.authorId,
      tags: { create: (seed.tags ?? []).map((name) => ({ tag: { connectOrCreate: { where: { name }, create: { name } } } })) },
    },
  });
  return 'created';
}

async function ensureTask(title: string, description: string, schema: TaskSchema, createdById: string) {
  const existing = await db.labTask.findFirst({ where: { title }, select: { id: true } });
  if (existing) return existing.id;
  const task = await db.labTask.create({
    data: { title, description, mode: schema.mode, schema: schema as unknown as Prisma.InputJsonValue, createdById },
    select: { id: true },
  });
  return task.id;
}

async function main() {
  console.log('Tạo tài khoản…');
  const instructor = await ensureUser(INSTRUCTOR.name, INSTRUCTOR.email, 'INSTRUCTOR');
  const students = [];
  for (let i = 1; i <= 9; i++) students.push(await ensureUser(`Sinh viên ${i} (demo)`, `sv${i}@example.com`, 'STUDENT'));

  console.log('Tạo nhóm…');
  const groups = [];
  for (const [index, name] of GROUPS.entries()) {
    const code = `DEMOG${index + 1}`;
    const group = await db.group.upsert({ where: { code }, create: { name, code }, update: {}, select: { id: true } });
    await db.groupMember.upsert({
      where: { userId_groupId: { userId: students[index].id, groupId: group.id } },
      create: { userId: students[index].id, groupId: group.id }, update: {},
    });
    groups.push(group);
  }

  console.log('Tạo bài và Run…');
  const tracking = await ensureTask(
    'Bám quỹ đạo sin khớp 1 (lớp demo)',
    'Mỗi nhóm đo hai lần quỹ đạo sin chu kỳ 4 s của khớp 1 rồi nộp CSV gồm time, ref, y. So sánh RMSE giữa các nhóm.',
    TRACKING_SCHEMA, instructor.id,
  );
  const step = await ensureTask(
    'Đáp ứng bước 1 rad (STEP)',
    'Cho bước nhảy từ 0 lên 1 rad. Nộp CSV gồm time, ref, y để tính vọt lố, thời gian tăng và thời gian xác lập.',
    STEP_SCHEMA, instructor.id,
  );

  let created = 0;
  for (let g = 0; g < 8; g++) {
    for (const n of [1, 2]) {
      const file = `G${g + 1}_run${n}.csv`;
      const outcome = await ensureRun({
        taskId: tracking, groupId: groups[g].id, authorId: students[g].id,
        label: `Lần đo ${n}`, file, csv: demoFile('class', file), schema: TRACKING_SCHEMA,
        tags: g === 6 ? ['excel'] : [n === 1 ? 'matlab' : 'simulink'],
        status: g < 3 ? 'APPROVED' : 'PENDING',
      });
      if (outcome === 'created') created++;
    }
  }

  const stepRuns: Array<Omit<RunSeed, 'taskId' | 'schema'>> = [
    { groupId: groups[0].id, authorId: students[0].id, label: 'Bước chuẩn', file: 'step_ok_comma.csv', csv: demoFile('step_ok_comma.csv'), tags: ['matlab'], status: 'APPROVED' },
    { groupId: groups[1].id, authorId: students[1].id, label: 'Thời gian xuất bằng ms', file: 'time_in_ms.csv', csv: demoFile('time_in_ms.csv'), timeScale: 0.001, tags: ['stm32'] },
    {
      groupId: groups[2].id, authorId: students[2].id, label: 'Có dòng hỏng', file: 'dirty_rows.csv', csv: demoFile('dirty_rows.csv'),
      status: 'FLAGGED', reviewNote: 'Dữ liệu có dòng hỏng nên chỉ số chưa đáng tin. Các em đo lại rồi nộp lại nhé.',
    },
  ];
  for (const run of stepRuns) if ((await ensureRun({ ...run, taskId: step, schema: STEP_SCHEMA })) === 'created') created++;

  console.log('Tạo bình luận…');
  const g5 = await db.run.findFirst({ where: { labTaskId: tracking, groupId: groups[4].id, label: 'Lần đo 1' }, select: { id: true } });
  if (g5) {
    const body = 'Nhóm em bám chậm hơn hẳn các nhóm khác. Em kiểm tra lại hệ số bộ điều khiển trước khi đo lại nhé.';
    const has = await db.comment.findFirst({ where: { runId: g5.id, body }, select: { id: true } });
    if (!has) await db.comment.create({ data: { runId: g5.id, authorId: instructor.id, body, tAnchor: 1 } });
  }

  console.log(`Xong. Đã tạo ${created} Run mới. Đăng nhập thử: ${INSTRUCTOR.email} hoặc sv1@example.com (mật khẩu: xem SEED_PASSWORD, mặc định Demo@12345).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
