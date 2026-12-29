// Swaps the sample content for one empty home page: node scripts/start-blank.ts
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))

// Git keeps the sample, so it can come back. Words that Git does not have yet would be lost for good.
let unsaved: string
try {
  unsaved = execFileSync('git', ['status', '--porcelain', '--', 'src/content', 'site.config.ts'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
} catch {
  unsaved = 'This folder is not under Git yet, so nothing removed could be brought back.'
}
if (unsaved && !process.argv.includes('--force')) {
  console.error(`Nothing was changed. Save your work with a commit first:\n${unsaved}`)
  process.exit(1)
}

for (const folder of ['pages', 'posts', 'images'])
  rmSync(`src/content/${folder}`, { recursive: true, force: true })
cpSync('src/site/blank', 'src/content', { recursive: true })

const settings = readFileSync('site.config.ts', 'utf8')
const blank = settings
  .replace(/^ {2}menu: \[[\s\S]*?^ {2}\],/m, "  menu: [{ label: 'Home', href: '/' }],")
  // The sample's own details only. A made-up phone number or address must never end up on someone's real site.
  .replace(/^ {2}contact: \{[\s\S]*?^ {2}\},/m, all =>
    all.includes('(555) 010-0100') ? '  contact: {},' : all,
  )
if (existsSync('site.config.ts') && blank !== settings) writeFileSync('site.config.ts', blank)
console.log(
  'Your site is now one empty home page: src/content/pages/home.mdx\nPut your own name and contact details in site.config.ts.',
)
