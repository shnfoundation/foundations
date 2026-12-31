// Checks content the way the site will read it, and says what is wrong in plain words.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { extname, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { z } from 'astro/zod'
import { type Node, attribute, codeIn, readMarkup, splitEntry } from './markup.ts'
import { run } from './run.ts'
import { readSections } from './sections.ts'

export interface Spec {
  contentTypes: { name: string; path: string; format: string; fields: SpecField[] }[]
}
export interface SpecField {
  name: string
  type: string
  required: boolean
  description?: string
  default?: unknown
  items?: string
}

let hooked = false
/** The content types from src/content.config.ts. `astro:content` exists only inside Astro, so it is stood in for. */
export async function readTypes(checker: URL): Promise<Record<string, z.ZodType>> {
  if (!hooked) {
    registerHooks({
      resolve: (id, context, next) =>
        id === 'astro:content'
          ? { url: 'data:text/javascript,export const defineCollection = c => c', shortCircuit: true }
          : next(id, context),
    })
    hooked = true
  }
  const { collections } = (await import(new URL('src/content.config.ts', checker).href)) as {
    collections: Record<string, { schema: z.ZodType }>
  }
  return Object.fromEntries(Object.entries(collections).map(([name, c]) => [name, c.schema]))
}

/** The fields of a content type as cms-publish.json lists them. */
export function specFields(type: z.ZodType): SpecField[] {
  const schema = z.toJSONSchema(type, {
    io: 'input',
    unrepresentable: 'any',
    override: ({ zodSchema, jsonSchema }) => {
      if (zodSchema._zod.def.type === 'date') jsonSchema.format = 'date'
    },
  })
  return Object.entries(schema.properties ?? {}).map(([name, field]) => {
    if (
      typeof field === 'boolean' ||
      field.type === 'object' ||
      (field.type === undefined && field.format !== 'date')
    )
      throw new Error(`The field ${name} is not one flat value, so an agent could not fill it in`)
    if (!field.description) throw new Error(`The field ${name} has no description`)
    const items = field.items as { type?: string } | undefined
    return {
      name,
      type: name === 'image' ? 'image' : field.format === 'date' ? 'date' : String(field.type),
      required: schema.required?.includes(name) ?? false,
      description: field.description,
      ...(field.default === undefined ? {} : { default: field.default }),
      ...(items?.type ? { items: items.type } : {}),
    }
  })
}

const files = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter(f => f.isFile())
        .map(f => join(f.parentPath, f.name))
        .sort()
    : []

/** Sections that show a picture people need described. */
const pictured = () =>
  new Set(
    readSections()
      .filter(s => s.options.some(o => o.name === 'imageAlt'))
      .map(s => s.name),
  )

/** Where a picture's file is. A name that starts with / is in public/. */
const missingImage = (site: string, name: string) =>
  existsSync(join(site, name.startsWith('/') ? 'public' : 'src/content/images', name))
    ? []
    : [`the picture ${name} is not in ${name.startsWith('/') ? 'public/' : 'src/content/images/'}`]

function imageProblems(nodes: Node[], site: string): string[] {
  const problems: string[] = []
  const sections = pictured()
  for (const node of nodes) {
    const name = node.name ?? node.tagName ?? ''
    const image = attribute(node, 'image')
    if (name === 'img' && !attribute(node, 'alt')?.trim())
      problems.push('a picture has no description. In ![ ]( ), write what it shows between the [ ]')
    // HTML written by hand in a .md file is not taken apart by the parser.
    if (node.type === 'raw' && /<img\b(?![^>]*\balt\s*=)/i.test(node.value ?? ''))
      problems.push('a picture has no description. Add alt="what it shows"')
    if (sections.has(name) && image && !attribute(node, 'imageAlt')?.trim())
      problems.push(`the picture in ${name} has no description. Add imageAlt="what it shows"`)
    for (const file of [image, attribute(node, 'imageStill')])
      if (file) problems.push(...missingImage(site, file))
  }
  return problems
}

const firstLine = (error: unknown) => String((error as Error).message).split('\n')[0]

/** Reads every entry. Returns one line for each problem, starting with the file. */
export async function checkEntries(site: string, checker: URL): Promise<string[]> {
  const spec = JSON.parse(readFileSync(new URL('cms-publish.json', checker), 'utf8')) as Spec
  const types = await readTypes(checker)
  const problems: string[] = []
  for (const { name, path } of spec.contentTypes)
    for (const file of files(join(site, path)).filter(f => /\.mdx?$/.test(f))) {
      const at = relative(site, file)
      const text = readFileSync(file, 'utf8')
      if (!/^---\r?\n[\s\S]*?^---/m.test(text)) {
        problems.push(`${at}: it must start with --- and its title, then --- again`)
        continue
      }
      let data: Record<string, unknown>
      let body: string
      try {
        ;({ frontmatter: data, content: body } = splitEntry(text))
      } catch (error) {
        problems.push(`${at}: the part between the --- lines cannot be read. ${firstLine(error)}`)
        continue
      }
      const result = types[name]?.safeParse(data, { reportInput: true })
      for (const issue of result?.error?.issues ?? []) {
        const field = issue.path.join('.')
        if (issue.code === 'unrecognized_keys')
          problems.push(
            ...issue.keys.map(
              key => `${at}: ${key} is not something a ${name} file can have. Check the spelling`,
            ),
          )
        else if (issue.input === undefined && issue.code !== 'custom')
          problems.push(`${at}: ${field} is missing`)
        else problems.push(`${at}: ${issue.code === 'custom' ? issue.message : `${field}: ${issue.message}`}`)
      }
      const { image, imageAlt } = data
      // The rule in the schema is only reached once every single field is right.
      if (image && !imageAlt && !problems.some(p => p.startsWith(`${at}: imageAlt is missing`)))
        problems.push(`${at}: imageAlt is missing. Say what the picture shows`)
      if (typeof image === 'string') problems.push(...missingImage(site, image).map(p => `${at}: ${p}`))
      try {
        problems.push(...imageProblems(readMarkup(file, body), site).map(p => `${at}: ${p}`))
      } catch (error) {
        problems.push(`${at}: the page cannot be read. ${firstLine(error)}`)
      }
    }
  return problems
}

const ALLOWED = /^(?:src\/content|public\/images)\//
const TYPES = new Set(['.md', '.mdx', '.json', '.webp', '.avif', '.jpg', '.jpeg', '.png', '.gif', '.gitkeep'])

/** Things in one page or post that would run as code. */
export function codeProblems(name: string, text: string): string[] {
  try {
    return codeIn(readMarkup(name, splitEntry(text).content))
  } catch (error) {
    // What cannot be read cannot be trusted.
    return [`it cannot be read. ${firstLine(error)}`]
  }
}

/** For an agent's content branch: refuses anything but words and pictures. */
export function checkChanges(site: string, against: string): string[] {
  const base = run('git', ['merge-base', against, 'HEAD'], site).trim()
  const changed = run('git', ['diff', '--name-status', '--no-renames', '-z', base, 'HEAD'], site).split('\0')
  const problems: string[] = run('git', ['status', '--porcelain'], site)
    .split('\n')
    .filter(Boolean)
    .map(line => `${line.slice(3)}: it is not saved yet, so it was not checked. Commit it, or take it back`)
  for (let i = 0; i + 1 < changed.length; i += 2) {
    const [status, name = ''] = [changed[i], changed[i + 1]]
    if (!ALLOWED.test(name)) {
      problems.push(`${name}: a content change may only touch src/content/ and public/images/`)
      continue
    }
    if (status === 'D') continue
    const kind = extname(name) || name.slice(name.lastIndexOf('/') + 1)
    if (!TYPES.has(kind.toLowerCase()))
      problems.push(
        kind.toLowerCase() === '.svg'
          ? `${name}: an SVG picture can hold code. Save it as .webp or .png`
          : `${name}: this kind of file is not content`,
      )
    // A link could point at any file on the computer that builds the site.
    else if (run('git', ['ls-tree', 'HEAD', '--', name], site).startsWith('120000'))
      problems.push(`${name}: a link to another file is not content`)
    else if (/^\.mdx?$/i.test(kind))
      problems.push(
        ...codeProblems(name, run('git', ['show', `HEAD:${name}`], site)).map(p => `${name}: ${p}`),
      )
  }
  return problems
}

export const folderUrl = (folder: string) => pathToFileURL(`${folder.replace(/\/$/, '')}/`)
