// Runs on the visitor's device. It keeps the pages they opened, for when there is no connection.
const SAVED = 'foundations-BUILD'
const OFFLINE = '/offline/'

/** Pages built ahead of time are the same for everyone. Anything made for one visitor is never kept. */
const mayKeep = response =>
  response.ok &&
  response.type === 'basic' &&
  !response.redirected &&
  // src/middleware.ts puts this on every answer from the server.
  !response.headers.has('x-request-id') &&
  !/no-store|private/i.test(response.headers.get('cache-control') ?? '')

let leaving = false
const keep = async (request, response) => {
  if (!leaving && mayKeep(response)) await (await caches.open(SAVED)).put(request, response)
}

/** Saves a page with the styles, scripts and fonts it names. */
const savePage = async address => {
  const response = await fetch(address, { cache: 'reload' })
  if (!mayKeep(response)) throw new Error(`${address} cannot be saved`)
  const files = new Set((await response.clone().text()).match(/\/_astro\/[\w./-]+\.(?:css|js|woff2)/g))
  const saved = await caches.open(SAVED)
  await Promise.all([saved.put(address, response), ...[...files].map(file => saved.add(file))])
}

const removeSaved = async except => {
  for (const name of await caches.keys())
    if (name.startsWith('foundations-') && name !== except) await caches.delete(name)
}

/** When the site no longer has `pwa` on, this worker takes itself and everything it saved away. */
const leaveIfOff = async () => {
  const response = await fetch('/version.json', { cache: 'no-store' })
  if (!response.ok) return
  const { pwa } = await response.json()
  if (pwa) return
  // Files of this page may still be arriving. They must not be saved again.
  leaving = true
  await self.registration.unregister()
  await removeSaved()
}

const page = async event => {
  try {
    const response = await fetch(event.request)
    const copy = response.clone()
    event.waitUntil(
      // Without what follows the `?`, which can be private, and would save one page many times.
      keep(new URL(event.request.url).pathname, copy)
        .then(leaveIfOff)
        .catch(() => undefined),
    )
    return response
  } catch {
    const saved = await caches.match(event.request, { ignoreSearch: true })
    return saved ?? (await caches.match(OFFLINE)) ?? Response.error()
  }
}

const file = async (event, neverChanges) => {
  const saved = await caches.match(event.request)
  if (saved && neverChanges) return saved
  try {
    const response = await fetch(event.request)
    event.waitUntil(keep(event.request, response.clone()).catch(() => undefined))
    return response
  } catch {
    return saved ?? Response.error()
  }
}

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      await Promise.all([savePage('/'), savePage(OFFLINE)])
      // The page that is open was loaded before this worker, so it is not saved yet.
      for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
        await savePage(new URL(client.url).pathname).catch(() => undefined)
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(removeSaved(SAVED).then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== self.location.origin) return
  if (request.mode === 'navigate') event.respondWith(page(event))
  else if (['style', 'script', 'font', 'image'].includes(request.destination))
    event.respondWith(file(event, pathname.startsWith('/_astro/')))
})
