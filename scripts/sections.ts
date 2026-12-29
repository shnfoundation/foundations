// Writes the list of page sections: npm run sections
import { writeFileSync } from 'node:fs'
import extension from '../src/site/astro.ts'
import { readSections, sectionList } from './lib/sections.ts'

const file = new URL('../src/core/ui/SECTIONS.md', import.meta.url)
const sections = readSections()
writeFileSync(file, sectionList(sections))
console.log(`src/core/ui/SECTIONS.md lists ${sections.length} sections.`)

// Sections from add-ons depend on the site, so they are shown here and not kept in a core file.
for (const feature of extension.features ?? [])
  for (const section of feature.sections ?? [])
    console.log(`From the add-on "${feature.name}": ${section.name}. ${section.description}`)
