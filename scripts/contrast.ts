// Is every text easy to read? node scripts/contrast.ts
// To try a colour first:      node scripts/contrast.ts '#7a1f3d' '#fcfcfd'
import { LOWEST, contrast, measure, siteColours } from './lib/contrast.ts'

const [text, ground] = process.argv.slice(2)
const verdict = (ratio: number) => `${ratio.toFixed(2)}:1  ${ratio >= LOWEST ? 'ok' : 'TOO FAINT'}`
if (text !== undefined) {
  if (!ground || ![text, ground].every(c => /^#[\da-f]{6}$/i.test(c))) {
    console.error("Give two colours, each as # and six digits: node scripts/contrast.ts '#7a1f3d' '#fcfcfd'")
    process.exit(1)
  }
  console.log(verdict(contrast(text, ground)))
} else {
  const measured = measure(siteColours())
  for (const m of measured)
    console.log(`${m.theme.padEnd(6)}${`${m.text} on ${m.ground}`.padEnd(26)}${verdict(m.ratio)}`)
  if (measured.some(m => m.ratio < LOWEST)) process.exit(1)
}
