import { getBaseUrl } from './utils';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface PersonSchemaOptions {
  name?: string;
  image?: string;
  jobTitle?: string;
  description?: string;
  email?: string;
  locality?: string;
  sameAs?: string[];
  knowsAbout?: string[];
}

export function toAbsoluteUrl(pathOrUrl: string, baseUrl = getBaseUrl()): string {
  if (!pathOrUrl) return baseUrl;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  return `${baseUrl}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export function getPersonSchema(options: PersonSchemaOptions = {}) {
  const baseUrl = getBaseUrl();
  const image = toAbsoluteUrl(options.image || '/images/about_portrait.jpg', baseUrl);
  const sameAs =
    options.sameAs && options.sameAs.length > 0
      ? options.sameAs.filter(Boolean)
      : [
          'https://www.linkedin.com/in/marcellojrc/',
          'https://www.instagram.com/marcellojrc/',
          'https://github.com/marcellojrc',
        ];

  const knowsAbout =
    options.knowsAbout && options.knowsAbout.length > 0
      ? options.knowsAbout
      : [
          'Arquitetura',
          'Planeamento Físico',
          'Modelação BIM',
          'Autodesk Revit',
          'Dynamo',
          'QGIS',
          'OpenStreetMap',
        ];

  return {
    '@type': 'Person',
    '@id': `${baseUrl}/#person`,
    name: options.name || 'Marcelo Júnior Cumbe',
    alternateName: ['Marcelo Cumbe', 'MarcelloJRC'],
    url: baseUrl,
    image,
    jobTitle:
      options.jobTitle || 'Arquiteto & Planeador Físico (Finalista UEM) · BIM & GIS',
    description:
      options.description ||
      'Estudante finalista de Arquitetura e Planeamento Físico na Universidade Eduardo Mondlane (UEM). Especializado em modelagem BIM (Autodesk Revit) e Sistemas de Informação Geográfica (SIG com QGIS) em Moçambique.',
    ...(options.email
      ? {
          email: options.email.startsWith('mailto:')
            ? options.email
            : `mailto:${options.email}`,
        }
      : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: options.locality || 'Catembe, Maputo',
      addressCountry: 'MZ',
    },
    alumniOf: {
      '@type': 'EducationalOrganization',
      name: 'Universidade Eduardo Mondlane (UEM)',
      url: 'https://www.uem.mz',
    },
    knowsAbout,
    sameAs,
  };
}

export function getWebSiteSchema(options?: { name?: string; description?: string }) {
  const baseUrl = getBaseUrl();
  return {
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    name: options?.name || 'MJC Architecture',
    alternateName: 'Marcelo Júnior Cumbe — Portfólio & CV de Arquitetura',
    url: baseUrl,
    inLanguage: 'pt-MZ',
    description:
      options?.description ||
      'Plataforma digital e portfólio profissional de arquitetura, planeamento físico, modelação BIM e cartografia SIG por Marcelo Júnior Cumbe.',
    publisher: {
      '@id': `${baseUrl}/#person`,
    },
  };
}

export function getBreadcrumbListSchema(items: BreadcrumbItem[]) {
  const baseUrl = getBaseUrl();
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => {
      const fullUrl = toAbsoluteUrl(item.url, baseUrl);
      return {
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: fullUrl,
      };
    }),
  };
}

export function getWebPageSchema(options: {
  path: string;
  name: string;
  description: string;
  type?: string;
  breadcrumbs?: BreadcrumbItem[];
}) {
  const baseUrl = getBaseUrl();
  const pageUrl = `${baseUrl}${options.path.startsWith('/') ? '' : '/'}${options.path}`;

  const schema: Record<string, unknown> = {
    '@type': options.type || 'WebPage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name: options.name,
    description: options.description,
    inLanguage: 'pt-MZ',
    isPartOf: {
      '@id': `${baseUrl}/#website`,
    },
    about: {
      '@id': `${baseUrl}/#person`,
    },
  };

  if (options.breadcrumbs && options.breadcrumbs.length > 0) {
    schema.breadcrumb = getBreadcrumbListSchema(options.breadcrumbs);
  }

  return schema;
}

export function getProjectListSchema(
  projects: Array<{
    slug: string;
    title: string;
    coverImage: string;
    category?: string;
  }>,
  listName = 'Projetos Arquitetónicos — MJC Architecture'
) {
  const baseUrl = getBaseUrl();

  return {
    '@type': 'ItemList',
    name: listName,
    numberOfItems: projects.length,
    itemListElement: projects.map((project, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: project.title,
      url: `${baseUrl}/projects/${project.slug}`,
      image: toAbsoluteUrl(project.coverImage, baseUrl),
    })),
  };
}

export function getProjectSchema(project: {
  slug: string;
  title: string;
  category: string;
  description: string;
  coverImage: string;
  location?: string | null;
  year?: string | number | null;
}) {
  const baseUrl = getBaseUrl();
  const projectUrl = `${baseUrl}/projects/${project.slug}`;
  const imageUrl = toAbsoluteUrl(project.coverImage, baseUrl);

  return {
    '@type': ['CreativeWork', 'VisualArtwork'],
    '@id': `${projectUrl}#project`,
    name: project.title,
    headline: `${project.title} — ${project.category}`,
    description: project.description,
    artform: 'Arquitetura',
    genre: project.category,
    url: projectUrl,
    image: imageUrl,
    ...(project.year ? { dateCreated: String(project.year) } : {}),
    creator: {
      '@id': `${baseUrl}/#person`,
    },
    author: {
      '@id': `${baseUrl}/#person`,
    },
    ...(project.location
      ? {
          locationCreated: {
            '@type': 'Place',
            name: project.location,
          },
        }
      : {}),
    isPartOf: {
      '@id': `${baseUrl}/#website`,
    },
    mainEntityOfPage: projectUrl,
  };
}
