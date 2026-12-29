// Reads a page or post with the same parser that builds the site, so a check can never see something
// other than what is published. Matching text with patterns instead has been fooled before.
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

interface Attribute {
  type: string
  name?: string
  /** Text, nothing (just the name), or code between { }. */
  value?: string | null | { value: string }
}
export interface Node {
  type: string
  value?: string
  /** HTML that Markdown made */
  tagName?: string
  properties?: Record<string, unknown>
  /** A section, or HTML written by hand in an .mdx file */
  name?: string | null
  attributes?: Attribute[]
  children?: Node[]
}

// The copies that Astro itself uses, wherever they are installed.
const from = (package_: string, parent: string | URL) => createRequire(parent).resolve(package_)
const mdx = from('@astrojs/mdx', import.meta.url)
const satteri = from('satteri', from('@astrojs/markdown-satteri', mdx))
const { mdxToHast, markdownToHast } = (await import(pathToFileURL(satteri).href)) as Record<
  'mdxToHast' | 'markdownToHast',
  (text: string) => Node
>
const { parseFrontmatter } = (await import(
  pathToFileURL(from('@astrojs/internal-helpers/frontmatter', mdx)).href
)) as { parseFrontmatter: (text: string) => { frontmatter: Record<string, unknown>; content: string } }

/** The fields between the --- lines, and everything after them. Throws when they cannot be read. */
export const splitEntry = parseFrontmatter

/** Every part of a page, outermost first. Throws when it cannot be read. */
export function readMarkup(name: string, body: string): Node[] {
  const all: Node[] = []
  const visit = (node: Node) => {
    all.push(node)
    node.children?.forEach(visit)
  }
  visit(name.endsWith('.mdx') ? mdxToHast(body) : markdownToHast(body))
  return all
}

/** An attribute's text. Undefined when it is missing, or is code. */
export function attribute(node: Node, name: string): string | undefined {
  const value = node.attributes ? node.attributes.find(a => a.name === name)?.value : node.properties?.[name]
  return typeof value === 'string' ? value : undefined
}

const TAGS = new Set(
  'a abbr b blockquote br caption code dd del details div dl dt em figcaption figure h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s small span strong sub summary sup table tbody td tfoot th thead tr u ul'.split(
    ' ',
  ),
)
const ATTRIBUTES = new Set(
  'alt class colspan datetime dir height href id lang loading open rowspan scope src title width'.split(' '),
)
const SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:'])
/** Browsers ignore spaces and control characters in front of and inside "javascript:". */
const scheme = (address: string) =>
  /^[a-z][a-z\d+.-]*:/i.exec(address.replace(/[\u0000-\u0020]/g, ''))?.[0].toLowerCase()

const LINK = /(?:href|src|url)$/i
const badAddress = (name: string, value: unknown) => {
  if (typeof value !== 'string') return false
  const start = scheme(value)
  return LINK.test(name)
    ? start !== undefined && !SCHEMES.has(start)
    : start === 'javascript:' || start === 'data:' || start === 'vbscript:'
}

/** What in this page is, or could become, code. A change to content may hold words, sections and pictures only. */
export function codeIn(nodes: Node[]): string[] {
  const problems = new Set<string>()
  const address = 'it has a link that is not a web, email or phone address'
  for (const node of nodes) {
    const { type, name, value = '' } = node
    if (type === 'mdxjsEsm') problems.add('it uses import or export, which a content change may not add')
    else if (type === 'raw')
      problems.add('it has HTML in it. Use plain Markdown, or save it as .mdx and use a section')
    else if (type === 'mdxFlowExpression' || type === 'mdxTextExpression') {
      // {/* a note */} is fine.
      if (!/^\s*\/\*(?:(?!\*\/)[\s\S])*\*\/\s*$/.test(value))
        problems.add('it has { } with code in it. To show a brace, write \\{')
    } else if (type === 'mdxJsxFlowElement' || type === 'mdxJsxTextElement') {
      const section = /^[A-Z]\w*$/.test(name ?? '')
      if (name && !section && !TAGS.has(name))
        problems.add(`it uses <${name}>, which a content change may not add`)
      for (const a of node.attributes ?? []) {
        const own = a.name ?? ''
        if (!own || (section ? /^on|:/i.test(own) : !ATTRIBUTES.has(own)))
          problems.add(`<${name ?? ''}> has ${own || '{...}'}, which a content change may not add`)
        // Plain values such as count={3} are fine.
        else if (typeof a.value === 'object' && a.value && !/^\s*(?:\d+|true|false)\s*$/.test(a.value.value))
          problems.add('it has { } with code in it. To show a brace, write \\{')
        else if (badAddress(own, a.value)) problems.add(address)
      }
    } else if (type === 'element') {
      if (Object.entries(node.properties ?? {}).some(([key, v]) => badAddress(key, v))) problems.add(address)
    } else if (type !== 'root' && type !== 'text' && type !== 'comment')
      problems.add(`it has something a content change may not add (${type})`)
  }
  return [...problems]
}
