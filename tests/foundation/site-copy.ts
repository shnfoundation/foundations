// Makes throwaway copies of this project, so tests can build sites with other settings.
import { execFile } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const project = fileURLToPath(new URL('../../', import.meta.url))
const SKIP = new Set([
  'node_modules',
  'dist',
  '.astro',
  '.git',
  '.netlify',
  '.env',
  'docs',
  'test-results',
  'playwright-report',
])

export const settings = (changes = ''): string => `
import { defineSite } from './src/core/config/site.ts'
export default defineSite({
  name: 'Test Pantry', url: 'https://pantry.example.org', description: 'A test.',
  menu: [{ label: 'Home', href: '/' }],
  auth: false, database: false, logging: false, email: false, pwa: false,
  ${changes}
})
`

/** Only what a program needs to start, so nothing on this computer changes the result. */
export const cleanEnv = (): Record<string, string> => ({
  PATH: process.env.PATH ?? '',
  HOME: process.env.HOME ?? '',
  NO_COLOR: '1',
  ASTRO_TELEMETRY_DISABLED: '1',
})

export interface Result {
  code: number
  output: string
}

export class SiteCopy {
  readonly dir: string
  /** `keep` leaves the project's own settings in place, to test the site as it is. */
  constructor({ keep = false } = {}) {
    // The real path: on a Mac the temporary folder is a link, which confuses Vite.
    this.dir = realpathSync(mkdtempSync(join(tmpdir(), 'foundations-')))
    for (const name of readdirSync(project))
      if (!SKIP.has(name)) cpSync(join(project, name), join(this.dir, name), { recursive: true })
    mkdirSync(join(this.dir, 'node_modules'))
    for (const name of readdirSync(join(project, 'node_modules')))
      // Vite and Astro keep a cache here. Shared, two builds at once would mix up their content.
      if (name === '@clerk')
        // It holds .astro files, which Astro only compiles when they are really inside the site.
        cpSync(join(project, 'node_modules', name), join(this.dir, 'node_modules', name), { recursive: true })
      else if (!name.startsWith('.vite') && name !== '.astro')
        symlinkSync(join(project, 'node_modules', name), join(this.dir, 'node_modules', name))
    if (keep) return
    this.write('site.config.ts', settings())
    this.write(
      'src/site/astro.ts',
      `import { extendSite } from '../core/routes.ts'\nexport default extendSite({})\n`,
    )
  }
  write(file: string, text: string): void {
    mkdirSync(dirname(join(this.dir, file)), { recursive: true })
    writeFileSync(join(this.dir, file), text)
  }
  read(file: string): string {
    return readFileSync(join(this.dir, file), 'utf8')
  }
  has(file: string): boolean {
    return existsSync(join(this.dir, file))
  }
  edit(file: string, from: string, to: string): void {
    const text = this.read(file)
    if (!text.includes(from)) throw new Error(`${file} does not contain ${from}`)
    this.write(
      file,
      text.replace(from, () => to),
    )
  }
  /** Gives the site its own small words, as a site in another language does. */
  translate(own: Record<string, string>): void {
    const file = 'src/content/words.json'
    this.write(file, JSON.stringify({ ...(JSON.parse(this.read(file)) as object), ...own }))
  }
  astro(...args: string[]): Promise<Result> {
    return this.run(join(this.dir, 'node_modules/.bin/astro'), args)
  }
  run(command: string, args: string[], env: Record<string, string> = {}): Promise<Result> {
    return new Promise(done => {
      execFile(
        command,
        args,
        { cwd: this.dir, env: { ...cleanEnv(), ...env }, maxBuffer: 1 << 26 },
        (error, stdout, stderr) => {
          done({
            code: error ? (typeof error.code === 'number' ? error.code : 1) : 0,
            output: `${stdout}\n${stderr}`,
          })
        },
      )
    })
  }
  /** Every built file, by its path in `dist/`. */
  built(folder = 'dist'): string[] {
    if (!this.has(folder)) return []
    return readdirSync(join(this.dir, folder), { recursive: true, withFileTypes: true })
      .filter(f => f.isFile())
      .map(f => join(f.parentPath, f.name).slice(join(this.dir, folder).length + 1))
  }
  /** Built files that contain this text. */
  builtWith(text: string, folder = 'dist'): string[] {
    return this.built(folder).filter(f => readFileSync(join(this.dir, folder, f)).includes(text))
  }
  remove(): void {
    if (basename(this.dir).startsWith('foundations-')) rmSync(this.dir, { recursive: true, force: true })
  }
}
