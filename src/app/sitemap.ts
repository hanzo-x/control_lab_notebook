import type { MetadataRoute } from 'next';

const siteUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/gioi-thieu', '/login', '/signup'].map((path) => ({ url: `${siteUrl}${path}` }));
}
