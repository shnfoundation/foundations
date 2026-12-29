import auth from '#auth'
import logging from '#logging'
import type { MiddlewareHandler } from 'astro'
import { sequence } from 'astro:middleware'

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
    logging.log({
      level: response.status >= 500 ? 'error' : 'info',
      message: 'request',
      status: response.status,
      ...entry(),
    })
    try {
      response.headers.set('x-request-id', requestId)
      return response
    } catch {
      // The headers of some responses, such as `Response.redirect()`, cannot be changed. A copy's can.
      // Only then: Astro keeps cookies on the original, and a copy would lose them.
      const copy = new Response(response.body, response)
      copy.headers.set('x-request-id', requestId)
      return copy
    }
  } catch (error) {
    logging.log({ level: 'error', message: 'request failed', error, status: 500, ...entry() })
    throw error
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

const onServer = sequence(record, ...(auth.middleware ? [auth.middleware] : []), identify)

/** Pages built ahead of time have no visitor, so none of this applies to them. */
export const onRequest: MiddlewareHandler = (context, next) =>
  context.isPrerendered ? next() : onServer(context, next)
