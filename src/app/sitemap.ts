import { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { getBaseUrl } from '@/lib/utils';
import { toAbsoluteUrl } from '@/lib/seo';

// O sitemap inclui projetos publicados e respetivas imagens em runtime.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();

  const [projects, portraitSetting] = await Promise.all([
    prisma.project.findMany({
      where: { published: true },
      select: {
        slug: true,
        updatedAt: true,
        coverImage: true,
        media: {
          select: { url: true },
          orderBy: { order: 'asc' },
          take: 8,
        },
      },
    }),
    prisma.siteSettings.findUnique({
      where: { key: 'about_portrait' },
    }),
  ]);

  const portraitUrl = toAbsoluteUrl(
    portraitSetting?.value || '/images/about_portrait.jpg',
    baseUrl
  );

  const projectEntries: MetadataRoute.Sitemap = projects.map((project) => {
    const rawImages = [
      project.coverImage,
      ...project.media.map((m) => m.url),
    ].filter(Boolean);
    const uniqueImages = Array.from(
      new Set(rawImages.map((img) => toAbsoluteUrl(img, baseUrl)))
    );

    return {
      url: `${baseUrl}/projects/${project.slug}`,
      lastModified: project.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.8,
      images: uniqueImages,
    };
  });

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
      images: [portraitUrl],
    },
    {
      url: `${baseUrl}/projects`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
      images: [portraitUrl],
    },
    {
      url: `${baseUrl}/experience`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.6,
    },
  ];

  return [...staticEntries, ...projectEntries];
}
