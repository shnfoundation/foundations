// Only for Foundations. An older site keeps its own copy of this workflow, so this must not run there.
import { existsSync, readFileSync } from 'node:fs'
import { matchesGlob } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const at = (name: string) => new URL(`../${name}`, import.meta.url)

interface Workflow {
  on: { pull_request_target: { paths: string[] } }
  permissions: Record<string, string>
  jobs: { content: { if: string; permissions?: unknown } }
}

describe.each(['.github/workflows/content-check.yml', 'scripts/site-files/workflows/content-check.yml'])(
  '%s',
  name => {
    const workflow = parse(readFileSync(at(name), 'utf8')) as Workflow
    const { paths } = workflow.on.pull_request_target
    const starts = (file: string) => paths.some(path => matchesGlob(file, path))

    it('starts for pages, posts and the short words', () => {
      for (const file of [
        'src/content/pages/home.mdx',
        'src/content/posts/meet-foundations.md',
        'src/content/words.json',
      ]) {
        expect(existsSync(at(file)), file).toBe(true)
        expect(starts(file), file).toBe(true)
      }
      expect(starts('src/content/posts/2027/news.md')).toBe(true)
    })

    it('does not start for other Markdown, code or pictures', () => {
      for (const file of [
        'README.md',
        'CHANGELOG.md',
        'docs/guides/set-up.md',
        '.claude/skills/site-setup/SKILL.md',
        'src/site/sample/posts/a.md',
        'src/content.config.ts',
        'src/content/other.json',
        'src/content/images/a.webp',
        'public/images/a.webp',
      ])
        expect(starts(file), file).toBe(false)
    })

    it('starts only from main, for a content branch of this repository, and may only read', () => {
      expect(Object.keys(workflow.on)).toEqual(['pull_request_target'])
      expect(workflow.permissions).toEqual({ contents: 'read' })
      expect(workflow.jobs.content.permissions).toBeUndefined()
      expect(workflow.jobs.content.if).toBe(
        "startsWith(github.head_ref, 'content/') && github.event.pull_request.head.repo.full_name == github.repository",
      )
    })
  },
)
