import auth from '#auth'
import database from '#database'
import logging from '#logging'
import type { MiddlewareHandler } from 'astro'
import { sequence } from 'astro:middleware'
import { pageRoles } from 'virtual:foundations'
import { roles } from './adapters/auth/contract.ts'

const withHeader = (response: Response, name: string, value: string): Response => {
  try {
    response.headers.set(name, value)
    return response
  } catch {
    // The headers of some responses, such as `Response.redirect()`, cannot be changed. A copy's can.
    // Only then: Astro keeps cookies on the original, and a copy would lose them.
    const copy = new Response(response.body, response)
    copy.headers.set(name, value)
    return copy
  }
}

/** Gives every visit an ID, records how it went, and sends the ID back so a person can quote it. */
const record: MiddlewareHandler = async (context, next) => {
  const requestId = crypto.randomUUID()
  const started = performance.now()
  const entry = () => ({
    requestId,
    method: context.request.method,
    path: context.url.pathname,
    durationMs: Math.round(performance.now() - started),
  })
  context.locals.requestId = requestId
  try {
    const response = await next()
    // A page is made while it is read, so an error in one of its parts only shows then.
    if (response.headers.get('content-type')?.startsWith('text/html')) await response.clone().arrayBuffer()
    logging.log({
      level: response.status >= 500 ? 'error' : 'info',
      message: 'request',
      status: response.status,
      ...entry(),
    })
    return withHeader(response, 'x-request-id', requestId)
  } catch (error) {
    logging.log({ level: 'error', message: 'request failed', error, status: 500, ...entry() })
    // While you are working on the site, Astro shows where it went wrong.
    if (import.meta.env.DEV) throw error
    return new Response(`Something went wrong. If you tell us about it, please mention ${requestId}`, {
      status: 500,
      headers: { 'x-request-id': requestId, 'cache-control': 'no-store' },
    })
  } finally {
    await logging.flush()
  }
}

/** Finds out who is signed in. When that is impossible, nobody is: protected pages then refuse. */
const identify: MiddlewareHandler = async (context, next) => {
  try {
    context.locals.session = await auth.getSession(context)
  } catch (error) {
    context.locals.session = null
    logging.log({
      level: 'error',
      message: 'could not check who is signed in',
      error,
      ...(context.locals.requestId ? { requestId: context.locals.requestId } : {}),
    })
  }
  return next()
}

/** The role a feature asks for on this page. Astro names the page, so how the address is typed does not matter. */
const roleFor = (routePattern: string) => pageRoles[routePattern.replace(/^\/+|\/+$/g, '')]

/** Opens a page with a role only for people who have it, or a higher one. Any doubt means no. */
const protect: MiddlewareHandler = async (context, next) => {
  const needed = roleFor(context.routePattern)
  if (!needed) return next()
  const { session, requestId } = context.locals
  if (!session) {
    const signIn = auth.signInUrl(context.url.pathname + context.url.search)
    return signIn ? context.redirect(signIn) : new Response('Please sign in.', { status: 401 })
  }
  try {
    const { role } = await database.getProfile(session)
    const least = roles.indexOf(needed)
    if (least < 0 || roles.indexOf(role) < least)
      return new Response('You do not have access to this page.', { status: 403 })
  } catch (error) {
    logging.log({
      level: 'error',
      message: 'could not check what someone may do',
      error,
      ...(requestId ? { requestId } : {}),
    })
    return new Response('This page is not available right now.', { status: 503 })
  }
  // Never kept on the device, not even by the browser's own memory of pages.
  return withHeader(await next(), 'cache-control', 'private, no-store')
}

const onServer = sequence(record, ...(auth.middleware ? [auth.middleware] : []), identify, protect)

/** Pages built ahead of time have no visitor, so none of this applies to them. */
export const onRequest: MiddlewareHandler = (context, next) => {
  if (!context.isPrerendered) return onServer(context, next)
  if (roleFor(context.routePattern))
    throw new Error(`${context.routePattern} is only for some people, so it cannot be built ahead of time`)
  return next()
}
