// Changes a role, or removes the row of someone who left. The database decides whether the person asking may.
import database from '#database'
import logging from '#logging'
import type { APIContext, APIRoute } from 'astro'
import { z } from 'astro/zod'
import { type Session, roles } from '../../adapters/auth/contract.ts'
import { NotAllowed } from '../../adapters/database/contract.ts'

const userId = z.string().min(1).max(255)
const answer = (status: number) =>
  new Response(null, { status, headers: { 'cache-control': 'private, no-store' } })

async function change<T>(
  { request, locals }: APIContext,
  shape: z.ZodType<T>,
  work: (session: Session, asked: T) => Promise<void>,
): Promise<Response> {
  const { session, requestId } = locals
  if (!session) return answer(401)
  // Another website cannot send this kind without asking the browser first, and this site never says yes.
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return answer(415)
  const asked = shape.safeParse(await request.json().catch(() => undefined))
  if (!asked.success) return answer(400)
  try {
    await work(session, asked.data)
    return answer(204)
  } catch (error) {
    if (error instanceof NotAllowed) return answer(403)
    logging.log({
      level: 'error',
      message: 'could not change a person',
      error,
      ...(requestId ? { requestId } : {}),
    })
    return answer(503)
  }
}

export const PUT: APIRoute = context =>
  change(context, z.object({ userId, role: z.enum(roles) }), (session, asked) =>
    database.setRole(session, asked.userId, asked.role),
  )

export const DELETE: APIRoute = context =>
  change(context, z.object({ userId }), (session, asked) => database.removeProfile(session, asked.userId))
