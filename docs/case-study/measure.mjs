// Measures a site the same way every time, so the old template and Foundations can be compared.
// Build the site first, then run (from the Foundations folder):
//   node docs/case-study/measure.mjs --dir <site> --out <report.md> --shots <folder> \
//     --pages home=/,about=/about/ --types "npx tsc --noEmit" --tests "npx vitest run" --build "npm run build"
// It serves the build itself, always compressed, so hosting differences do not count.
import { execFile, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { parseArgs, promisify } from 'node:util'
import { gzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'

const LIGHTHOUSE = 'lighthouse@13.9.1'
const { values: args } = parseArgs({
  options: {
    dir: { type: 'string' },
    out: { type: 'string' },
    shots: { type: 'string' },
    pages: { type: 'string' },
    title: { type: 'string', default: 'Measurements' },
    types: { type: 'string' },
    tests: { type: 'string' },
    build: { type: 'string' },
    'skip-lighthouse': { type: 'boolean', default: false },
  },
})
if (!args.dir || !args.out || !args.pages) throw new Error('--dir, --out and --pages are required')
const dir = resolve(args.dir)
const pages = args.pages.split(',').map(p => p.split('='))
const out = mkdtempSync(join(tmpdir(), 'measure-'))

const run = command => {
  const started = performance.now()
  const r = spawnSync(command, {
    cwd: dir,
    shell: true,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1' },
  })
  return { text: `${r.stdout}\n${r.stderr}`, seconds: (performance.now() - started) / 1000, code: r.status }
}
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
const kb = bytes => (bytes / 1024).toFixed(1)

// Counts that need no server.
const lock = JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8'))
const totals = [['Packages in the lock file', Object.keys(lock.packages).filter(Boolean).length]]
if (args.build) {
  const times = [1, 2, 3].map(() => {
    const r = run(args.build)
    if (r.code !== 0) throw new Error(`the build failed:\n${r.text.slice(-2000)}`)
    return r.seconds
  })
  totals.push(['Build time, middle of three (seconds)', middle(times).toFixed(1)])
}
if (args.types) {
  const { text, code } = run(args.types)
  const errors = text.match(/error(?: TS\d+|\s+ts\(\d+\))/g)?.length ?? 0
  if (code !== 0 && errors === 0) throw new Error(`the type check did not run:\n${text.slice(-2000)}`)
  totals.push(['Type errors', errors])
}
if (args.tests) {
  const { text } = run(args.tests)
  const line = /^\s*Tests\s+(.+)$/m.exec(text)?.[1]
  if (!line) throw new Error(`the tests did not run:\n${text.slice(-2000)}`)
  const count = word => Number(new RegExp(`(\\d+) ${word}`).exec(line)?.[1] ?? 0)
  totals.push([
    'Failing unit tests',
    `${count('failed')} of ${count('failed') + count('passed') + count('skipped')}`,
  ])
}

// One server for both kinds of build: files first, then the app if the site has one.
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
}
const entry = join(dir, 'dist/server/entry.mjs')
const root = existsSync(entry) ? join(dir, 'dist/client') : join(dir, 'dist')
const PORT = 4390
let app
if (existsSync(entry)) {
  app = spawn('node', [entry], {
    cwd: dir,
    stdio: 'ignore',
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(PORT + 1) },
  })
  for (let i = 0; ; i++) {
    if (
      await fetch(`http://127.0.0.1:${PORT + 1}/`).then(
        () => true,
        () => false,
      )
    )
      break
    if (i > 100) throw new Error('the built app did not start')
    await new Promise(r => setTimeout(r, 100))
  }
}
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const file = [join(root, path), join(root, path, 'index.html')].find(
    f => f.startsWith(root) && existsSync(f) && statSync(f).isFile(),
  )
  let status = 200
  let type
  let body
  if (file) {
    body = readFileSync(file)
    type = TYPES[extname(file)] ?? 'application/octet-stream'
  } else if (app) {
    const r = await fetch(`http://127.0.0.1:${PORT + 1}${req.url}`)
    status = r.status
    type = r.headers.get('content-type') ?? 'text/plain'
    body = Buffer.from(await r.arrayBuffer())
  } else {
    status = 404
    type = 'text/plain'
    body = Buffer.from('not found')
  }
  const text = /text|javascript|json|xml/.test(type)
  res.writeHead(status, {
    'content-type': type,
    ...(text ? { 'content-encoding': 'gzip' } : {}),
    'cache-control': 'max-age=600',
  })
  res.end(text ? gzipSync(body) : body)
}).listen(PORT, '127.0.0.1')

const base = `http://localhost:${PORT}`
const browser = await chromium.launch()
const rows = []
try {
  for (const [name, path] of pages) {
    const page = await browser.newPage()
    const sent = { css: [], js: [] }
    const reading = []
    page.on('response', r => {
      const type = r.headers()['content-type'] ?? ''
      const kind = /css/.test(type) ? 'css' : /javascript/.test(type) ? 'js' : null
      if (kind && r.ok()) reading.push(r.body().then(b => sent[kind].push(b)))
    })
    const reply = await page.goto(base + path, { waitUntil: 'networkidle' })
    if (!reply?.ok()) throw new Error(`${path} answered ${reply?.status()}`)
    await Promise.all(reading)
    // What sits inside the page counts too, or a site could hide weight there.
    const html = await reply.text()
    for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) sent.css.push(Buffer.from(m[1]))
    for (const m of html.matchAll(
      /<script(?![^>]*(?:\ssrc=|application\/(?:ld\+)?json))[^>]*>([\s\S]*?)<\/script>/g,
    ))
      if (m[1].trim()) sent.js.push(Buffer.from(m[1]))
    const size = list => [
      list.reduce((n, b) => n + gzipSync(b).length, 0),
      list.reduce((n, b) => n + b.length, 0),
    ]
    await page.close()

    if (args.shots) {
      mkdirSync(args.shots, { recursive: true })
      for (const colorScheme of ['light', 'dark'])
        for (const [screen, width, height] of [
          ['phone', 390, 844],
          ['desktop', 1280, 900],
        ]) {
          const view = await browser.newPage({ colorScheme, viewport: { width, height } })
          await view.goto(base + path, { waitUntil: 'networkidle' })
          await view.screenshot({
            path: join(args.shots, `${name}-${screen}-${colorScheme}.jpg`),
            type: 'jpeg',
            quality: 70,
            fullPage: true,
          })
          await view.close()
        }
    }

    const scores = []
    if (!args['skip-lighthouse'])
      for (let i = 0; i < 3; i++) {
        const json = join(out, `${name}-${i}.json`)
        // Not the synchronous kind: that would freeze the server this very process runs.
        await promisify(execFile)(
          'npx',
          [
            '--yes',
            LIGHTHOUSE,
            base + path,
            '--quiet',
            '--output=json',
            `--output-path=${json}`,
            '--chrome-flags=--headless=new',
          ],
          {
            timeout: 120_000,
            maxBuffer: 1 << 26,
            env: { ...process.env, CHROME_PATH: chromium.executablePath() },
          },
        )
        scores.push(JSON.parse(readFileSync(json, 'utf8')).categories)
      }
    rows.push({
      name,
      path,
      css: size(sent.css),
      js: size(sent.js),
      scores: ['performance', 'accessibility', 'best-practices', 'seo'].map(c =>
        scores.length ? middle(scores.map(s => Math.round(s[c].score * 100))) : '-',
      ),
    })
    console.log(name, 'done')
  }
} finally {
  await browser.close()
  server.close()
  app?.kill()
}

const table = (head, body) =>
  [head, head.map(() => '---'), ...body].map(r => `| ${r.join(' | ')} |`).join('\n')
writeFileSync(
  args.out,
  `# ${args.title}

Written by \`docs/case-study/measure.mjs\`. Sizes are KB (1,024 bytes), compressed and then as is, and include styles and scripts inside the page. Lighthouse uses its phone setting and shows the middle of three runs.

${table(
  ['Page', 'Address', 'CSS', 'JavaScript'],
  rows.map(r => [r.name, `\`${r.path}\``, ...[r.css, r.js].map(s => `${kb(s[0])} (${kb(s[1])})`)]),
)}

${table(
  ['Page', 'Performance', 'Accessibility', 'Best practices', 'SEO'],
  rows.map(r => [r.name, ...r.scores]),
)}

${table(['Whole project', 'Value'], totals)}
`,
)
console.log(`wrote ${args.out}`)
