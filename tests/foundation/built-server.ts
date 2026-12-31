// Runs a built site as Netlify does: plain files first, then the server's code. Started by `serveBuilt` below.
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { type IncomingMessage, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { type SiteCopy, cleanEnv } from './site-copy.ts'

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
}

/** Starts the site with these keys. `base` is its address, and `stop` ends it. */
export async function serveBuilt(site: SiteCopy, env: Record<string, string>) {
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), site.dir], {
    env: { ...cleanEnv(), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let output = ''
  const base = await new Promise<string>((found, failed) => {
    const read = (chunk: Buffer) => {
      output += chunk.toString()
      const at = /ready (http:\S+)/.exec(output)?.[1]
      if (at) found(at)
    }
    child.stdout.on('data', read)
    child.stderr.on('data', read)
    child.on('exit', () => {
      failed(new Error(output))
    })
  })
  return { base, output: () => output, stop: () => child.kill() }
}

const asRequest = (request: IncomingMessage, base: string) => {
  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers))
    for (const one of [value ?? []].flat()) headers.append(name, one)
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
  // Joined as text: `new URL('//account', base)` would read "account" as another website.
  return new Request(base + (request.url ?? '/'), {
    method: request.method ?? 'GET',
    headers,
    ...(hasBody ? { body: Readable.toWeb(request) as ReadableStream, duplex: 'half' } : {}),
  } as RequestInit)
}

if (import.meta.main) {
  const dir = process.argv[2] ?? ''
  // Resend's address is fixed, so its messages are caught here. Nothing in a test may leave this computer.
  const real = globalThis.fetch
  globalThis.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input)
    if (url.host === 'api.resend.com') return real(`${process.env.RESEND_STUB ?? ''}${url.pathname}`, init)
    if (!['localhost', '127.0.0.1'].includes(url.hostname))
      throw new Error(`A test tried to reach ${url.host}`)
    return real(input, init)
  }
  const { default: handle } = (await import(
    pathToFileURL(join(dir, '.netlify/v1/functions/ssr/ssr.mjs')).href
  )) as { default: (request: Request, context: object) => Promise<Response> }
  const server = createServer((request, response) => {
    const base = `http://localhost:${(server.address() as AddressInfo).port}`
    const send = async () => {
      const asked = asRequest(request, base)
      let file = join(dir, 'dist', decodeURIComponent(new URL(asked.url).pathname))
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
      if (request.method === 'GET' && existsSync(file)) {
        response.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream')
        createReadStream(file).pipe(response)
        return
      }
      const answer = await handle(asked, { ip: request.socket.remoteAddress })
      response.statusCode = answer.status
      answer.headers.forEach((value, name) => response.appendHeader(name, value))
      response.end(Buffer.from(await answer.arrayBuffer()))
    }
    send().catch((error: unknown) => {
      console.error(error)
      response.writeHead(500).end()
    })
  })
  server.listen(0, () => {
    console.log(`ready http://localhost:${(server.address() as AddressInfo).port}`)
  })
}
