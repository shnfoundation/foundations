// Reads the page sections from their files, so the list agents use cannot drift from the code.
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

export interface Option {
  name: string
  required: boolean
  /** The choices, for an option that takes one of a few words. */
  choices: string[]
  type: string
  description: string
}
export interface Section {
  name: string
  description: string
  options: Option[]
  /** True when words or other sections go between its tags. */
  holdsContent: boolean
}

const folder = new URL('../../src/core/ui/sections/', import.meta.url)

const comment = (node: ts.Node, source: ts.SourceFile): string =>
  (ts.getLeadingCommentRanges(source.text, node.pos) ?? [])
    .map(r => source.text.slice(r.pos, r.end))
    .filter(c => c.startsWith('/**'))
    .map(c =>
      c
        .replace(/^\/\*\*|\*\/$|^\s*\* ?/gm, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .at(-1) ?? ''

export function readSection(name: string, text: string): Section {
  const [, code = '', markup = ''] = /^---\n([\s\S]*?)\n---([\s\S]*)$/.exec(text) ?? []
  const source = ts.createSourceFile(`${name}.ts`, code, ts.ScriptTarget.Latest, true)
  const options: Option[] = []
  for (const node of source.statements)
    if (ts.isInterfaceDeclaration(node) && node.name.text === 'Props')
      for (const member of node.members)
        if (ts.isPropertySignature(member) && member.type) {
          const types = ts.isUnionTypeNode(member.type) ? [...member.type.types] : [member.type]
          options.push({
            name: member.name.getText(source),
            required: !member.questionToken,
            choices: types
              .filter(t => ts.isLiteralTypeNode(t))
              .map(t => t.getText(source).replace(/^'|'$/g, '')),
            type: member.type.getText(source),
            description: comment(member, source),
          })
        }
  const first = source.statements[0]
  const description = first ? comment(first, source) : ''
  if (!description) throw new Error(`${name}.astro has no description. Start it with /** One sentence. */`)
  for (const o of options)
    if (!o.description) throw new Error(`${name}.astro: the option ${o.name} has no description`)
  return { name, description, options, holdsContent: /<slot\b/.test(markup) }
}

export const readSections = (): Section[] =>
  readdirSync(folder)
    .filter(file => file.endsWith('.astro'))
    .sort()
    .map(file =>
      readSection(file.replace('.astro', ''), readFileSync(fileURLToPath(new URL(file, folder)), 'utf8')),
    )

export function sectionList(sections: Section[]): string {
  const lines = [
    '# Page sections',
    '',
    'Written by `npm run sections` from the files in `src/core/ui/sections/`. Do not edit it here.',
    '',
    'Use a section by name in any `.mdx` file in `src/content/`. Nothing needs to be imported. Pictures are named by their file in `src/content/images/`. Plain paragraphs, headings, lists and links work between sections too.',
    '',
  ]
  for (const s of sections) {
    lines.push(`## ${s.name}`, '', s.description, '')
    for (const o of s.options) {
      const kind = o.choices.length ? o.choices.map(c => `\`${c}\``).join(' or ') : o.type
      lines.push(`- \`${o.name}\` (${o.required ? 'needed' : 'optional'}, ${kind}): ${o.description}`)
    }
    if (s.holdsContent) lines.push('- Content goes between the tags.')
    lines.push('')
  }
  return `${lines.join('\n').trimEnd()}\n`
}
