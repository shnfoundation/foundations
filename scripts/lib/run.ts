import { spawnSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

/** Something the person can fix. It is shown as plain words, without a stack trace. */
export class Stop extends Error {}

export interface Ran {
  ok: boolean
  code: number
  out: string
  error: string
}

/** Runs a program without a shell, so a name or a message can never become a command. */
export function attempt(
  command: string,
  args: string[],
  cwd: string,
  input?: string,
  env?: Record<string, string>,
): Ran {
  const r = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    ...(input === undefined ? {} : { input }),
    ...(env ? { env: { ...process.env, ...env } } : {}),
  })
  return {
    ok: r.status === 0,
    code: r.status ?? 1,
    out: r.stdout ?? '',
    error: r.error?.message ?? r.stderr ?? '',
  }
}

export function run(command: string, args: string[], cwd: string, input?: string): string {
  const r = attempt(command, args, cwd, input)
  if (!r.ok) throw new Stop(`This did not work: ${command} ${args.join(' ')}\n${(r.error || r.out).trim()}`)
  return r.out
}

/** Hands results to the next step of a GitHub workflow. Does nothing anywhere else. */
export function setOutput(values: Record<string, string>): void {
  const file = process.env.GITHUB_OUTPUT
  if (!file) return
  for (const [name, value] of Object.entries(values)) {
    const end = randomUUID()
    appendFileSync(file, `${name}<<${end}\n${value}\n${end}\n`)
  }
}

export function summary(text: string): void {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`)
}

/** Runs a script's main function and turns a Stop into a short message. */
export async function main(work: () => Promise<number> | number): Promise<void> {
  try {
    process.exitCode = await work()
  } catch (error) {
    if (!(error instanceof Stop)) throw error
    console.error(error.message)
    summary(error.message)
    process.exitCode = 1
  }
}
