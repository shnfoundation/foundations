// A throwaway Supabase on this computer or in a check on GitHub. It needs Docker and Supabase's command line.
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Stop, attempt } from '../lib/run.ts'

export const FOLDER = 'supabase/migrations'

export interface LocalOptions {
  /** Tells several apart. Two with the same name cannot run at once. */
  name: string
  /** The first of the ports it uses. Not the usual ones, so a project you are working on is left alone. */
  port: number
  /** With a key it also answers requests, and accepts tokens signed with it. Without, it is only a database. */
  key?: object
}

export class LocalDatabase {
  readonly dir = mkdtempSync(join(tmpdir(), 'foundations-db-'))
  readonly url: string
  readonly api: string
  private readonly full: boolean
  private readonly id: string

  constructor({ name, port, key }: LocalOptions) {
    this.full = Boolean(key)
    this.id = `foundations-${name}`
    this.api = `http://127.0.0.1:${port}`
    this.url = `postgresql://postgres:postgres@127.0.0.1:${port + 1}/postgres`
    mkdirSync(join(this.dir, FOLDER), { recursive: true })
    const off = ['db.pooler', 'studio', 'local_smtp', 'storage', 'realtime', 'edge_runtime', 'analytics']
    writeFileSync(
      join(this.dir, 'supabase/config.toml'),
      [
        `project_id = "${this.id}"`,
        `[api]\nport = ${port}\nschemas = ["public"]\nmax_rows = 1000`,
        `[db]\nport = ${port + 1}\nshadow_port = ${port + 2}\nmajor_version = 17`,
        `[auth]\nenabled = true${key ? '\nsigning_keys_path = "./signing_keys.json"' : ''}`,
        ...off.map(section => `[${section}]\nenabled = false`),
      ].join('\n'),
    )
    if (key) writeFileSync(join(this.dir, 'supabase/signing_keys.json'), JSON.stringify([key]))
  }

  /** Runs Supabase's command line here, whatever the outcome. */
  try(...args: string[]) {
    return attempt('supabase', [...args, '--workdir', this.dir, '--agent', 'no'], this.dir)
  }
  run(...args: string[]): string {
    const r = this.try(...args)
    if (!r.ok)
      throw new Stop(`This did not work: supabase ${args.join(' ')}\n${`${r.out}\n${r.error}`.trim()}`)
    return r.out
  }

  write(files: Record<string, string>): this {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(this.dir, FOLDER, name), text)
    return this
  }
  /** Copies a folder of `supabase/`, such as `tests`. */
  copy(from: string, folder: string): boolean {
    if (!existsSync(from)) return false
    cpSync(from, join(this.dir, 'supabase', folder), { recursive: true })
    return true
  }

  start(): this {
    // One that was left running, by a run that was stopped, would be used again with its old keys and data.
    this.try('stop', '--no-backup')
    this.run(...(this.full ? ['start'] : ['db', 'start']))
    return this
  }
  /** The publishable key of a full one. */
  publishableKey(): string {
    return (JSON.parse(this.run('status', '-o', 'json')) as { PUBLISHABLE_KEY: string }).PUBLISHABLE_KEY
  }
  query<T = Record<string, unknown>>(sql: string): T[] {
    const out = this.run('db', 'query', sql, '--db-url', this.url, '--output-format', 'json')
    const read = JSON.parse(out || '[]') as T[] | { rows?: T[]; data?: T[] }
    return Array.isArray(read) ? read : (read.rows ?? read.data ?? [])
  }
  /** Runs SQL that answers with nothing. */
  execute(sql: string): void {
    this.run('db', 'query', sql, '--db-url', this.url)
  }
  /** Runs a whole file of SQL, as pasting it into Supabase's editor does. */
  paste(sql: string): void {
    const args = ['exec', '-i', `supabase_db_${this.id}`, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1']
    const r = attempt('docker', args, this.dir, sql)
    if (!r.ok) throw new Stop(r.error)
  }
  stop(): void {
    this.try('stop', '--no-backup')
    rmSync(this.dir, { recursive: true, force: true })
  }
}
