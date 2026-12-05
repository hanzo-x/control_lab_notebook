import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ILLUSTRATIONS } from '@/components/app/EmptyState';

const root = process.cwd();
const dir = join(root, 'public', 'illustrations');

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });
}

describe('ảnh minh họa trong public/illustrations', () => {
  it('mỗi tên khai báo trong EmptyState có tệp .png thật', () => {
    for (const name of ILLUSTRATIONS) expect(existsSync(join(dir, `${name}.png`)), `${name}.png`).toBe(true);
  });

  it('mọi đường dẫn /illustrations/... viết trong mã nguồn đều có tệp thật', () => {
    const refs = new Set<string>();
    for (const file of sourceFiles(join(root, 'src'))) {
      for (const match of readFileSync(file, 'utf8').matchAll(/\/illustrations\/([a-z0-9-]+\.(?:png|webp))/g)) refs.add(match[1]!);
    }
    expect(refs.size).toBeGreaterThanOrEqual(10);
    for (const ref of refs) expect(existsSync(join(dir, ref)), ref).toBe(true);
  });

  it('chỉ có ảnh .png hoặc .webp và mỗi tệp không quá 300 KB', () => {
    const files = readdirSync(dir);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(file, file).toMatch(/^[a-z0-9-]+\.(png|webp)$/);
      expect(statSync(join(dir, file)).size, file).toBeLessThanOrEqual(300 * 1024);
    }
  });

  it('không có ảnh nào trong public/illustrations mà mã nguồn không dùng', () => {
    const used = new Set<string>(ILLUSTRATIONS.map((name) => `${name}.png`));
    for (const file of sourceFiles(join(root, 'src'))) {
      for (const match of readFileSync(file, 'utf8').matchAll(/\/illustrations\/([a-z0-9-]+\.(?:png|webp))/g)) used.add(match[1]!);
    }
    const unused = readdirSync(dir).filter((file) => !used.has(file));
    expect(unused, 'ảnh thừa làm nặng bản triển khai').toEqual([]);
  });
});
