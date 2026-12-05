import type { MetadataRoute } from 'next';

const siteUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: '*',
      allow: ['/', '/gioi-thieu'],
      disallow: ['/api/', '/tasks', '/runs', '/groups', '/account', '/dev'],
    }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
