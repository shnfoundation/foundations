import type { APIRoute } from 'astro'
import { site } from 'virtual:foundations'
import { colour } from './colours.ts'

export const GET: APIRoute = () =>
  Response.json({
    id: '/',
    name: site.name,
    // A phone cuts a longer name off under the icon by itself.
    short_name: site.name,
    description: site.description,
    lang: site.language,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: colour('paper'),
    background_color: colour('paper'),
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  })
