import { describe, it, expect } from 'vitest';
import * as seo from '@/lib/seo';
import manifest from '@/app/manifest';

describe('SEO & Structured Data', () => {
  it('getPersonSchema aceita dados dinâmicos do CMS e inclui knowsAbout', () => {
    const schema = seo.getPersonSchema({
      name: 'Marcelo Júnior Cumbe',
      jobTitle: 'Arquiteto & Especialista BIM',
      description: 'Biografia personalizada do CMS.',
      image: 'https://store.public.blob.vercel-storage.com/retrato.jpg',
      email: 'marcelo@exemplo.com',
      knowsAbout: ['Autodesk Revit', 'QGIS', 'Arquitetura Bioclimática'],
      sameAs: ['https://www.linkedin.com/in/marcellojrc/'],
    });

    expect(schema.name).toBe('Marcelo Júnior Cumbe');
    expect(schema.jobTitle).toBe('Arquiteto & Especialista BIM');
    expect(schema.description).toBe('Biografia personalizada do CMS.');
    expect(schema.image).toBe('https://store.public.blob.vercel-storage.com/retrato.jpg');
    expect(schema.email).toBe('mailto:marcelo@exemplo.com');
    expect(schema.knowsAbout).toEqual([
      'Autodesk Revit',
      'QGIS',
      'Arquitetura Bioclimática',
    ]);
    expect(schema.sameAs).toEqual(['https://www.linkedin.com/in/marcellojrc/']);
  });

  it('getProjectListSchema gera ItemList válido para catálogo de obras', () => {
    const fn = (seo as Record<string, unknown>).getProjectListSchema as
      | ((
          projects: Array<{ slug: string; title: string; coverImage: string }>,
          name?: string
        ) => Record<string, unknown>)
      | undefined;

    expect(typeof fn).toBe('function');
    const listSchema = fn!(
      [
        {
          slug: 'casa-q28c25',
          title: 'Casa Q28C25',
          coverImage: '/images/proj01_01.jpg',
        },
        {
          slug: 'centro-cultural',
          title: 'Centro Cultural',
          coverImage: 'https://store.public.blob.vercel-storage.com/centro.jpg',
        },
      ],
      'Obras Selecionadas'
    );

    expect(listSchema['@type']).toBe('ItemList');
    expect(listSchema.name).toBe('Obras Selecionadas');
    expect(listSchema.numberOfItems).toBe(2);
    const items = listSchema.itemListElement as Array<Record<string, unknown>>;
    expect(items).toHaveLength(2);
    expect(items[0].position).toBe(1);
    expect(String(items[0].url)).toContain('/projects/casa-q28c25');
  });

  it('manifest.ts define identidade MJC válida para PWA e motores de busca', () => {
    const m = manifest();
    expect(m.short_name).toBe('MJC');
    expect(m.theme_color).toBe('#0c0c0d');
    expect(m.icons && m.icons.length).toBeGreaterThan(0);
  });
});
