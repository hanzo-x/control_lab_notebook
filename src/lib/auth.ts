import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';

import { getDb } from '@/lib/db';

export function instructorEmails(): Set<string> {
  return new Set(
    (process.env.INSTRUCTOR_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

interface CreateAuthOptions {
  withNextCookies?: boolean;
}

export function createAuth({ withNextCookies = true }: CreateAuthOptions = {}) {
  const githubId = process.env.GITHUB_CLIENT_ID;
  const githubSecret = process.env.GITHUB_CLIENT_SECRET;
  return betterAuth({
    database: prismaAdapter(getDb(), { provider: 'postgresql' }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
    socialProviders: githubId && githubSecret ? { github: { clientId: githubId, clientSecret: githubSecret } } : {},
    user: {
      additionalFields: {
        role: { type: 'string', required: false, defaultValue: 'STUDENT', input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, role: instructorEmails().has(user.email.toLowerCase()) ? 'INSTRUCTOR' : 'STUDENT' },
          }),
        },
      },
    },
    plugins: withNextCookies ? [nextCookies()] : [],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as unknown as { clnAuth?: Auth };

export function getAuth(): Auth {
  if (!globalForAuth.clnAuth) globalForAuth.clnAuth = createAuth();
  return globalForAuth.clnAuth;
}
