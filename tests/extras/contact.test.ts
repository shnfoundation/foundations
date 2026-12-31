import { describe, expect, it } from 'vitest'
import { TRAP, limiter, receive } from '../../src/features/contact/receive.ts'
import { memoryEmail } from '../foundation/memory-adapters.ts'

const good = { name: 'Ann Lee', email: 'ann@example.org', message: 'When are you open?' }
const post = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
  new Request('https://site.test/contact/send', {
    method: 'POST',
    body: new URLSearchParams(fields).toString(),
    headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
  })
const setup = (broken = false) => {
  const box = memoryEmail()
  const options = {
    email: (broken ? box.broken : box.adapter) ?? box.adapter,
    to: 'office@example.org',
    subject: (name: string) => `Message from ${name}`,
    mayTry: limiter(),
  }
  return { sent: box.sent, try: (request: Request, who = '1.1.1.1') => receive(request, who, options) }
}

describe('the contact form', () => {
  it('sends one message that can be answered', async () => {
    const s = setup()
    expect(await s.try(post(good))).toEqual({ ok: true })
    expect(s.sent()).toHaveLength(1)
    expect(s.sent()[0]).toMatchObject({
      to: 'office@example.org',
      subject: 'Message from Ann Lee',
      replyTo: 'ann@example.org',
    })
    expect(s.sent()[0]?.text).toContain('When are you open?')
  })

  it.each([
    ['a second line in the name', { name: 'Ann\r\nBcc: all@example.org' }, 400],
    ['a second line in the address', { email: 'ann@example.org\nBcc: all@example.org' }, 400],
    ['no address', { email: '' }, 400],
    ['only spaces', { message: '   ' }, 400],
    ['a message that is too long', { message: 'x'.repeat(5001) }, 413],
    ['a name that is too long', { name: 'x'.repeat(101) }, 413],
    ['a huge post', { message: 'x'.repeat(70_000) }, 413],
  ])('refuses %s, and sends nothing', async (_what, change, status) => {
    const s = setup()
    expect(await s.try(post({ ...good, ...change }))).toMatchObject({ ok: false, status })
    expect(s.sent()).toEqual([])
  })

  it('takes the longest message a browser allows, which counts a new line once and sends it as two', async () => {
    const s = setup()
    const message = 'x\n'.repeat(2500)
    expect(await s.try(post({ ...good, message: message.replaceAll('\n', '\r\n') }))).toEqual({ ok: true })
  })

  it('stops reading a huge post that lies about its size', async () => {
    let given = 0
    const body = new ReadableStream<Uint8Array>({
      pull: c => {
        given += 1
        c.enqueue(new Uint8Array(16_384))
      },
    })
    const request = new Request('https://site.test/', {
      method: 'POST',
      body,
      duplex: 'half',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    } as RequestInit)
    expect(await setup().try(request)).toMatchObject({ status: 413 })
    expect(given).toBeLessThan(10)
  })

  it('takes a long message in any alphabet', async () => {
    expect(await setup().try(post({ ...good, message: '言'.repeat(5000) }))).toEqual({ ok: true })
  })

  it('tells a program that all went well, and sends nothing', async () => {
    const s = setup()
    expect(await s.try(post({ ...good, [TRAP]: 'https://spam.example' }))).toEqual({ ok: true })
    expect(s.sent()).toEqual([])
  })

  it('keeps what was typed when sending fails', async () => {
    expect(await setup(true).try(post(good))).toEqual({
      ok: false,
      problem: 'failed',
      status: 502,
      typed: good,
    })
  })

  it('makes one visitor wait after a few messages, and nobody else', async () => {
    const s = setup()
    for (let n = 0; n < 5; n++) expect((await s.try(post(good))).ok).toBe(true)
    expect(await s.try(post(good))).toMatchObject({ status: 429 })
    expect((await s.try(post(good), '2.2.2.2')).ok).toBe(true)
    let now = 0
    const may = limiter(() => now)
    for (let n = 0; n < 5; n++) may('a')
    expect(may('a')).toBe(false)
    now = 10 * 60_000 + 1
    expect(may('a')).toBe(true)
  })
})
