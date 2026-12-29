// Builds this site with a few test pages added, and serves the files as a plain static host would.
import { copyFileSync, createReadStream, existsSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SiteCopy, project } from '../foundation/site-copy.ts'

const site = new SiteCopy({ keep: true })
const stop = () => {
  site.remove()
  process.exit(0)
}
process.on('SIGTERM', stop).on('SIGINT', stop)

const fixtures = fileURLToPath(new URL('fixtures/', import.meta.url))
for (const folder of ['images', 'posts', 'pages'])
  mkdirSync(join(site.dir, 'src/content', folder), { recursive: true })
copyFileSync(join(fixtures, 'every-section.mdx'), join(site.dir, 'src/content/pages/test-sections.mdx'))
copyFileSync(join(fixtures, 'test-picture.webp'), join(site.dir, 'src/content/images/test-picture.webp'))
site.write(
  'src/content/posts/test-draft.md',
  '---\ntitle: test-draft\ndescription: test-draft\ndate: 2020-01-01\ntags: [test-draft]\ndraft: true\n---\ntest-draft\n',
)
// Old enough to come after a site's own posts, and enough of them to need a second page.
for (let n = 10; n < 22; n++)
  site.write(
    `src/content/posts/test-post-${n}.md`,
    `---\ntitle: Test post ${n}\ndescription: A test.\ndate: 1990-01-${n}\ntags: [Test Ñandú]\n---\n\n## One\n\nWords.\n\n## Two\n\nWords.\n`,
  )
site.write(
  'src/pages/test-untitled.astro',
  "---\nimport Layout from '../core/ui/Layout.astro'\n---\n<Layout><h1>No title</h1></Layout>\n",
)

rmSync(join(site.dir, 'dist'), { recursive: true, force: true })
const { code, output } = await site.astro('build')
if (code) {
  console.error(output)
  site.remove()
  process.exit(1)
}

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
}
const dist = join(site.dir, 'dist')
createServer((request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname))
  let file = join(dist, path)
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) {
    response.statusCode = 404
    file = join(dist, '404.html')
  }
  response.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream')
  createReadStream(file).pipe(response)
}).listen(Number(process.env.PORT ?? 4322), () => {
  console.log(`Serving a test copy of ${project}`)
})
