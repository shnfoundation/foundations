// Small throwaway Git repositories for the upgrade and release tests.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'

const made: string[] = []

export class Repo {
  readonly dir: string
  constructor(...init: string[]) {
    this.dir = realpathSync(mkdtempSync(join(tmpdir(), 'foundations-repo-')))
    made.push(this.dir)
    this.git('init', '--quiet', '-b', 'main', ...init)
    this.git('config', 'user.name', 'Test')
    this.git('config', 'user.email', 'test@example.org')
    this.git('config', 'commit.gpgsign', 'false')
  }
  git(...args: string[]): string {
    return execFileSync('git', args, {
      cwd: this.dir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  }
  write(files: Record<string, string>): this {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(dirname(join(this.dir, name)), { recursive: true })
      writeFileSync(join(this.dir, name), text)
    }
    return this
  }
  read(name: string): string {
    return readFileSync(join(this.dir, name), 'utf8')
  }
  save(message: string): string {
    this.git('add', '--all')
    this.git('commit', '--quiet', '--allow-empty', '-m', message)
    return this.git('rev-parse', 'HEAD')
  }
}

export function removeRepos(): void {
  for (const dir of made.splice(0))
    if (basename(dir).startsWith('foundations-repo-')) rmSync(dir, { recursive: true, force: true })
}
