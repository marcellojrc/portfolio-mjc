import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MJC — Marcelo Júnior Cumbe | Arquitetura & Planeamento Físico',
    short_name: 'MJC',
    description:
      'Portfólio e CV de arquitetura, planeamento físico, modelação BIM (Revit) e cartografia GIS por Marcelo Júnior Cumbe.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0c0c0d',
    theme_color: '#0c0c0d',
    lang: 'pt-MZ',
    icons: [
      {
        src: '/icon',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
