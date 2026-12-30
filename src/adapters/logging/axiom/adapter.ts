import type { LogEntry, LoggingAdapter } from '../contract.ts'

const GONE = '[removed]'
const rules: [RegExp, string][] = [
  // Visitors choose part of this text, so no rule may take longer than its length: each repeat has a limit.
  // "Authorization: Bearer abc", "password=abc", "token": "abc", and the same inside an address
  [/\b(bearer|basic)\s+[^\s"',;&]+/gi, `$1 ${GONE}`],
  [
    /((?:password|passwd|pwd|secret|token|api[-_]?key|authorization|cookie|signature|credential)[\w-]{0,40}["']?\s*[=:]\s*["']?)(?!bearer\b|basic\b)[^\s"'&,;]+/gi,
    `$1${GONE}`,
  ],
  // Anything shaped like a session token or a well-known kind of key
  [/\beyJ[\w-]+\.[\w-]+(?:\.[\w-]*)?/g, GONE],
  [
    /\b(?:sk|pk|rk|whsec|re|xaat|xapt|xoxb|ghp|gho|ghs|github_pat|sb_secret|sb_publishable)[-_][\w-]{8,}/g,
    GONE,
  ],
  // The password in postgres://person:password@host, then email addresses, also as written in a web address
  [/(\/\/[^\s:/@]*:)[^\s/@]+@/g, `$1${GONE}@`],
  [/[\w.+-]{1,64}(?:@|%40)[\w-]+(?:\.[\w-]+)+/gi, GONE],
]

/** Takes out keys, passwords and email addresses. */
export const scrub = (text: string): string =>
  rules.reduce((clean, [find, put]) => clean.replace(find, put), text)

/** An error in words, with what caused it. A database error is a plain object, so those are read too. */
const describe = (error: unknown, depth = 0): { error: string; stack?: string } => {
  const { message, stack, code, cause } = (
    typeof error === 'object' && error ? error : { message: String(error) }
  ) as { message?: unknown; stack?: unknown; code?: unknown; cause?: unknown }
  const own = [code, message ?? 'unknown'].filter(v => v !== undefined && v !== '').join(': ')
  const why = cause !== undefined && depth < 3 ? ` (because: ${describe(cause, depth + 1).error})` : ''
  return { error: own + why, ...(typeof stack === 'string' ? { stack } : {}) }
}

/** How long the end of a request may wait for Axiom. */
const PATIENCE = 2000

export function axiomLogging(
  {
    token,
    dataset,
    url = 'https://us-east-1.aws.edge.axiom.co',
  }: { token: string; dataset: string; url?: string | undefined },
  send: typeof fetch = fetch,
): LoggingAdapter {
  const address = `${url.replace(/\/+$/, '')}/v1/ingest/${encodeURIComponent(dataset)}`
  let waiting: Record<string, unknown>[] = []
  const onTheWay = new Set<Promise<void>>()

  const deliver = async (entries: Record<string, unknown>[]) => {
    try {
      const response = await send(address, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(entries),
        signal: AbortSignal.timeout(PATIENCE),
      })
      const { failed = 0 } = response.ok ? ((await response.json()) as { failed?: number }) : { failed: 1 }
      if (failed) throw new Error(`Axiom answered ${response.status}`)
    } catch (error) {
      // The host keeps what is written here, so nothing is lost.
      console.error(scrub(`The log service did not take these: ${describe(error).error}`))
      for (const entry of entries) console.error(JSON.stringify(entry))
    }
  }

  return {
    provider: 'axiom',
    log: ({ error, message, path, ...rest }: LogEntry) => {
      try {
        const { error: what, stack } = error === undefined ? { error: undefined } : describe(error)
        waiting.push({
          _time: new Date().toISOString(),
          ...rest,
          message: scrub(message),
          ...(path === undefined ? {} : { path: scrub(path) }),
          ...(what === undefined ? {} : { error: scrub(what) }),
          ...(stack === undefined ? {} : { stack: scrub(stack) }),
        })
      } catch {
        console.error('An entry could not be logged')
      }
    },
    flush: async () => {
      if (waiting.length) {
        const sending: Promise<void> = deliver(waiting).finally(() => onTheWay.delete(sending))
        waiting = []
        onTheWay.add(sending)
      }
      // Another visit may have taken this one's entries along. The host can stop the server once this ends.
      await Promise.all(onTheWay)
    },
  }
}
