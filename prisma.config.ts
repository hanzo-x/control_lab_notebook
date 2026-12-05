import { defineConfig } from 'prisma/config';

// Prisma 7 không tự đọc file .env, nên nạp thủ công (bỏ qua nếu không có file).
try {
  process.loadEnvFile('.env');
} catch {
  // Không có .env: dùng biến môi trường của hệ thống (Vercel, GitHub Actions...).
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Giá trị giữ chỗ chỉ để lệnh `prisma generate` chạy được khi chưa có cơ sở dữ liệu.
    url: process.env.DATABASE_URL ?? 'postgresql://placeholder:placeholder@localhost:5432/placeholder',
  },
});
