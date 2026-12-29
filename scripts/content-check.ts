// Checks every page and post: npm run content:check
// For an agent's branch, which may change only content:
//   npm run content:check -- --against origin/main
// After a change to src/content.config.ts, to tell agents about the new fields:
//   npm run content:check -- --update-spec
// On GitHub the checker comes from main and `--site` is the branch, so a branch cannot change its own checker.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { type Spec, checkChanges, checkEntries, readTypes, specFields } from './lib/content.ts'
import { Stop, main, summary } from './lib/run.ts'

const here = new URL('../', import.meta.url)
await main(async () => {
  const { values } = parseArgs({
    options: { against: { type: 'string' }, site: { type: 'string' }, 'update-spec': { type: 'boolean' } },
  })
  const site = values.site ? resolve(values.site) : fileURLToPath(here)
  if (values['update-spec']) {
    const file = new URL('cms-publish.json', here)
    const spec = JSON.parse(readFileSync(file, 'utf8')) as Spec
    const types = await readTypes(here)
    for (const [name, type] of Object.entries(types)) {
      const entry = spec.contentTypes.find(t => t.name === name)
      if (!entry)
        throw new Stop(
          `Add ${name} to contentTypes in cms-publish.json, with its path and format, then run this again`,
        )
      entry.fields = specFields(type)
    }
    writeFileSync(file, `${JSON.stringify(spec, null, 2)}\n`)
    console.log('cms-publish.json matches src/content.config.ts.')
    return 0
  }
  const problems = [
    ...(values.against ? checkChanges(site, values.against) : []),
    ...(await checkEntries(site, here)),
  ]
  const text = problems.length
    ? `This cannot be published yet:\n${problems.map(p => `- ${p}`).join('\n')}`
    : 'The content is ready to publish.'
  console[problems.length ? 'error' : 'log'](text)
  summary(text)
  return problems.length ? 1 : 0
})
