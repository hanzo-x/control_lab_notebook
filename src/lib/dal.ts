import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { getAuth } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { Actor, Role } from '@/lib/types';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email } = session.user;
  const role: Role = (session.user as { role?: string }).role === 'INSTRUCTOR' ? 'INSTRUCTOR' : 'STUDENT';
  return { id, name, email, role };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireInstructor(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'INSTRUCTOR') redirect('/tasks');
  return user;
}

const loadGroupIds = cache(async (userId: string): Promise<string[]> => {
  const rows = await getDb().groupMember.findMany({ where: { userId }, select: { groupId: true } });
  return rows.map((row) => row.groupId);
});

export async function getActor(user: SessionUser): Promise<Actor> {
  return { userId: user.id, role: user.role, groupIds: await loadGroupIds(user.id) };
}
