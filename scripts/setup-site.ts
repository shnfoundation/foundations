// Turns a fresh copy of Foundations into a site of its own: node scripts/setup-site.ts
// It removes what belongs only to Foundations. Safe to run twice.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Stop, attempt, main, run } from './lib/run.ts'
import { siteInstructions } from './lib/upgrade.ts'

const site = fileURLToPath(new URL('../', import.meta.url))
const at = (name: string) => join(site, name)

const ONLY_FOUNDATIONS = [
  'docs/case-study',
  'docs/devrelay',
  '.claude/skills/build-story',
  '.github/build-notes.test.ts',
  '.github/content-check.test.ts',
  '.github/node-version.test.ts',
  '.github/pull_request_template.md',
  '.github/dependabot.yml',
  'CHANGELOG.md',
]
const FOUNDATIONS_WORKFLOWS = [
  'astro-latest.yml',
  'build-notes.yml',
  'shared-ci.yml',
  'shared-content-check.yml',
  'shared-migrations.yml',
  'shared-release.yml',
  'shared-upgrade.yml',
]

// What Foundations says about itself. Only these are taken out, so a page or a post you added stays.
const ABOUT_FOUNDATIONS = [
  ...['404', 'about', 'blog', 'contact', 'features', 'home', 'install', 'tags'].map(n => `pages/${n}.mdx`),
  ...['draft-example', 'how-we-built-it', 'meet-foundations', 'what-is-coming'].map(n => `posts/${n}.md`),
]

// The legal pages are Foundations' own promises. They go even when other words are kept.
const LEGAL = ['privacy', 'terms'].map(n => `src/content/pages/${n}.mdx`)

/** Whether every one of these files still says something Foundations itself once said. */
function asShipped(files: string[]): boolean {
  const { repository } = JSON.parse(readFileSync(at('foundations.json'), 'utf8')) as { repository: string }
  if (!attempt('git', ['fetch', '--quiet', repository, 'main'], site).ok)
    throw new Stop(
      `Nothing was changed. To be sure your words are safe, this needs Git and ${repository}. Try again when you are online.`,
    )
  return files.every(file => {
    const now = run('git', ['hash-object', file], site).trim()
    return run('git', ['log', '--format=', '--raw', '--no-abbrev', 'FETCH_HEAD', '--', file], site).includes(
      ` ${now} `,
    )
  })
}

/** Puts the sample organization where the pages about Foundations are. All of it, or nothing. */
function swapInSample(sample: string): void {
  // Every file the swap would take away or write over. One the owner deleted has nothing to lose.
  const incoming = ['pages', 'posts', 'images'].flatMap(folder =>
    readdirSync(at(`${sample}/${folder}`)).map(name => `src/content/${folder}/${name}`),
  )
  const touched = [
    ...new Set(['site.config.ts', ...ABOUT_FOUNDATIONS.map(f => `src/content/${f}`), ...incoming]),
  ].filter(file => existsSync(at(file)))
  if (!asShipped(touched)) {
    console.log(`Your words were kept. The sample organization is in ${sample}, if you want to look.`)
    return
  }
  for (const file of ABOUT_FOUNDATIONS) rmSync(at(`src/content/${file}`), { force: true })
  for (const folder of ['pages', 'posts', 'images'])
    cpSync(at(`${sample}/${folder}`), at(`src/content/${folder}`), { recursive: true })
  cpSync(at(`${sample}/site.config.ts.sample`), at('site.config.ts'))
  rmSync(at(sample), { recursive: true })
  console.log('Swapped the pages about Foundations for a sample organization.')
}

await main(() => {
  const remote = attempt('git', ['remote', 'get-url', 'origin'], site).out.trim()
  if (/[/:]shnfoundation\/foundations(?:\.git)?$/i.test(remote))
    throw new Stop('This is Foundations itself. Make your own copy first with "Use this template" on GitHub.')

  // Only Foundations has this file, and it is removed last. Without it, the rest belongs to the owner.
  const mark = '.github/build-notes.mjs'
  if (!existsSync(at(mark))) {
    console.log('This was already done.')
    return 0
  }
  // Foundations' own pages are about Foundations. A new site starts from the sample instead.
  const sample = 'src/site/sample'
  if (existsSync(at(sample))) swapInSample(sample)
  // One the owner has rewritten is theirs, and stays.
  for (const file of LEGAL.filter(f => existsSync(at(f)) && asShipped([f]))) rmSync(at(file))
  // What SHN Inc. sells goes too. A page rewritten so that it no longer names SHN Inc. is the owner's.
  const offer = at('src/content/pages/services.mdx')
  if (existsSync(offer) && readFileSync(offer, 'utf8').includes('SHN Inc.')) rmSync(offer)

  const removed = [...ONLY_FOUNDATIONS, ...FOUNDATIONS_WORKFLOWS.map(w => `.github/workflows/${w}`)].filter(
    name => existsSync(at(name)),
  )
  for (const name of removed) rmSync(at(name), { recursive: true })

  // Small workflow files that call the shared ones, so they are kept up to date from there.
  const own = at('scripts/site-files/workflows')
  mkdirSync(at('.github/workflows'), { recursive: true })
  for (const name of readdirSync(own)) cpSync(join(own, name), at(`.github/workflows/${name}`))

  if (existsSync(at('AGENTS.md')))
    writeFileSync(at('AGENTS.md'), siteInstructions(readFileSync(at('AGENTS.md'), 'utf8')))
  cpSync(at('scripts/site-files/README.md'), at('README.md'))
  rmSync(at(mark))
  console.log(`Removed what only Foundations needs:\n${[...removed, mark].map(r => `  ${r}`).join('\n')}`)
  return 0
})
