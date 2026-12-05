import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';

const globalForDb = globalThis as unknown as { clnDb?: PrismaClient };

export function getDb(): PrismaClient {
  if (!globalForDb.clnDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('Thiếu biến môi trường DATABASE_URL. Hãy sao chép .env.example thành .env và điền địa chỉ cơ sở dữ liệu.');
    }
    globalForDb.clnDb = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  }
  return globalForDb.clnDb;
}
