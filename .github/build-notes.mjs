// Stops a pull request that leaves its build notes empty. The description comes in as PR_BODY.
import { pathToFileURL } from 'node:url'

const NOTES = ['Time', 'Challenges', 'Decisions', 'Changes from the plan']

/** The names of the notes that are missing or empty. */
export function emptyNotes(body) {
  const text = body.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '')
  const section = /^## Build notes[ \t]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text)?.[1] ?? ''
  return NOTES.filter(name => {
    const note = new RegExp(`^[-*] \\*\\*${name}:\\*\\*([\\s\\S]*?)(?=^[-*] \\*\\*|(?![\\s\\S]))`, 'm').exec(
      section,
    )
    return !/[\p{L}\p{N}]/u.test(note?.[1] ?? '')
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const empty = emptyNotes(process.env.PR_BODY ?? '')
  if (empty.length) {
    console.error(`Please fill in these build notes in the pull request description: ${empty.join(', ')}.`)
    process.exit(1)
  }
  console.log('Build notes are filled in.')
}
