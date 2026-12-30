// Checks a contact form before anything is sent. It knows nothing about pages, so a test can run it.
import { z } from 'astro/zod'
import type { EmailAdapter } from '../../adapters/email/contract.ts'

export const longest = { name: 100, email: 254, message: 5000 }
/** Enough for the longest message in any alphabet, as a form encodes it. */
const MAX_BYTES = 64 * 1024
/** The field that people never see. A program fills in everything. */
export const TRAP = 'website'

export type Problem = 'invalid' | 'tooLong' | 'tooMany' | 'failed'
export interface Typed {
  name: string
  email: string
  message: string
}
export type Received = { ok: true } | { ok: false; problem: Problem; status: number; typed: Typed }

const fields = z.object({
  // No line breaks or other control characters: the name goes into the subject.
  name: z
    .string()
    .trim()
    .min(1)
    .regex(/^\P{Cc}+$/u),
  email: z.email().max(longest.email),
  message: z.string().trim().min(1),
})

/** Reads no more than it should, whatever size the sender claims. */
async function read(request: Request): Promise<string | undefined> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return undefined
  const parts: Uint8Array[] = []
  let size = 0
  for await (const part of request.body ?? []) {
    size += part.length
    if (size > MAX_BYTES) return undefined
    parts.push(part)
  }
  return Buffer.concat(parts).toString('utf8')
}

const WINDOW = 10 * 60_000
const ALLOWED = 5

/** Lets each visitor send a few messages, then asks them to wait. */
// ponytail: counts on this server only. Hosts run several, so use a shared store if spam gets through.
export function limiter(now: () => number = Date.now): (visitor: string) => boolean {
  const seen = new Map<string, number[]>()
  return visitor => {
    const since = now() - WINDOW
    for (const [who, times] of seen) if ((times.at(-1) ?? 0) <= since) seen.delete(who)
    const recent = (seen.get(visitor) ?? []).filter(t => t > since)
    if (recent.length >= ALLOWED) return false
    seen.set(visitor, [...recent, now()])
    return true
  }
}

export async function receive(
  request: Request,
  visitor: string,
  {
    email,
    to,
    subject,
    mayTry,
  }: {
    email: EmailAdapter
    to: string
    subject: (name: string) => string
    mayTry: (visitor: string) => boolean
  },
): Promise<Received> {
  const empty: Typed = { name: '', email: '', message: '' }
  const no = (problem: Problem, status: number, typed = empty): Received => ({
    ok: false,
    problem,
    status,
    typed,
  })
  if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/x-www-form-urlencoded')
    return no('invalid', 415)
  const body = await read(request)
  if (body === undefined) return no('tooLong', 413)
  const form = new URLSearchParams(body)
  const typed: Typed = {
    name: form.get('name') ?? '',
    email: (form.get('email') ?? '').trim(),
    // A browser counts a new line as one character, and sends it as two.
    message: (form.get('message') ?? '').replaceAll('\r\n', '\n'),
  }
  // It is told that all went well, so it does not try another way.
  if (form.get(TRAP)) return { ok: true }
  if (typed.message.length > longest.message || typed.name.length > longest.name)
    return no('tooLong', 413, typed)
  const checked = fields.safeParse(typed)
  if (!checked.success) return no('invalid', 400, typed)
  if (!mayTry(visitor)) return no('tooMany', 429, typed)
  const { name, message } = checked.data
  const result = await email.send({
    to,
    subject: subject(name),
    text: `${message}\n\n${name}\n${checked.data.email}`,
    replyTo: checked.data.email,
  })
  if (result.sent) return { ok: true }
  return result.reason === 'invalid' ? no('invalid', 400, typed) : no('failed', 502, typed)
}
