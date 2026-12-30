import type { APIRoute } from 'astro'
import worker from './worker.js?raw'

/** A new name for every build, so a release replaces what the last one saved. */
export const GET: APIRoute = () =>
  new Response(worker.replace('BUILD', String(Date.now())), {
    headers: { 'content-type': 'text/javascript' },
  })
