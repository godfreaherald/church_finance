import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Church Finance',
    short_name: 'Church Finance',
    description: 'Record tithes, offerings and expenses, and download reports.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f3f5f9',
    theme_color: '#1f2a44',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
