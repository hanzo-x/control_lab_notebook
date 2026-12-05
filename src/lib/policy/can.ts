import type { Actor, PolicyAction, PolicyContext } from '@/lib/types';

export function can(actor: Actor, action: PolicyAction, ctx?: PolicyContext): boolean {
  if (actor.role === 'INSTRUCTOR') {
    switch (action) {
      case 'task:create': case 'task:update': case 'task:delete':
      case 'run:read': case 'run:review': case 'run:delete': case 'comment:create': case 'comment:delete': return true;
      default: return false;
    }
  }
  if (actor.role !== 'STUDENT') return false;
  const own = typeof ctx?.runGroupId === 'string' && actor.groupIds.includes(ctx.runGroupId);
  switch (action) {
    case 'group:create': case 'group:join': return true;
    case 'run:create': case 'run:read': case 'comment:create': return own;
    case 'run:delete': case 'run:update': return own && ctx?.authorId === actor.userId;
    case 'comment:delete': return typeof ctx?.authorId === 'string' && ctx.authorId === actor.userId;
    case 'group:update': case 'group:leave': return own;
    default: return false;
  }
}
