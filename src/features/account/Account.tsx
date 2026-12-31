// Based on Auk's React examples for the box and the button.
import { useState } from 'react'
import type { Words } from '../../core/ui/lib/words.ts'

interface Props {
  userId: string
  role: string
  since: string
  /** What makes this person the first super admin. Left out for someone who already is one. */
  setupLine: string | undefined
  peopleLink: string | undefined
  words: Words
}

function Copy({ text, label, words }: { text: string; label: string; words: Words }) {
  const [copied, setCopied] = useState(false)
  return (
    <>
      <button
        type="button"
        className="auk-button"
        data-variant="secondary"
        aria-label={`${words.copy}: ${label}`}
        onClick={() => {
          // Without permission the text is still there to select by hand.
          navigator.clipboard.writeText(text).then(
            () => setCopied(true),
            () => undefined,
          )
        }}
      >
        {words.copy}
      </button>{' '}
      <span role="status">{copied && words.copied}</span>
    </>
  )
}

export default function Account({ userId, role, since, setupLine, peopleLink, words }: Props) {
  return (
    <>
      <dl className="auk-box">
        <dt className="label">{words.yourRole}</dt>
        <dd>{role}</dd>
        <dt className="label">{words.memberSince}</dt>
        <dd>{since}</dd>
        <dt className="label">{words.yourId}</dt>
        <dd>
          <code>{userId}</code> <Copy text={userId} label={words.yourId} words={words} />
        </dd>
      </dl>
      {peopleLink && (
        <p>
          <a href={peopleLink}>{words.people}</a>
        </p>
      )}
      {setupLine && (
        <details>
          <summary>{words.firstAdmin}</summary>
          <p>{words.firstAdminHelp}</p>
          <pre tabIndex={0}>
            <code>{setupLine}</code>
          </pre>
          <Copy text={setupLine} label={words.firstAdmin} words={words} />
        </details>
      )}
    </>
  )
}
