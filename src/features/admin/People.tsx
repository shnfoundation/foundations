// Based on Auk's React examples for the button and the alert. Auk has no table or select, so those are plain HTML.
import { useEffect, useState } from 'react'
import type { Role } from '../../adapters/auth/contract.ts'
import type { Words } from '../../core/ui/lib/words.ts'

interface Person {
  userId: string
  role: Role
  name?: string
  email?: string
  /** The sign-in provider no longer has them. */
  gone: boolean
}

interface Props {
  me: string
  /** Only for what is shown. The database decides what is allowed. */
  mayChange: boolean
  start: Person[]
  roleNames: Record<Role, string>
  words: Words
}

const send = (method: 'PUT' | 'DELETE', body: object): Promise<number> =>
  fetch('/api/people', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then(
    response => response.status,
    () => 0,
  )

export default function People({ me, mayChange, start, roleNames, words }: Props) {
  const [people, setPeople] = useState(start)
  const [picked, setPicked] = useState<Record<string, Role>>({})
  // Until this script runs, a choice or a press would be lost without a word.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
  }, [])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string }>()

  const change = async (method: 'PUT' | 'DELETE', body: object, done: string, then: () => void) => {
    if (busy) return
    setBusy(true)
    setResult(undefined)
    const status = await send(method, body)
    if (status === 204) then()
    setResult({
      ok: status === 204,
      text: status === 204 ? done : status === 403 ? words.notAllowed : words.tryAgain,
    })
    setBusy(false)
  }

  return (
    <>
      <div
        className="auk-alert"
        data-variant={result?.ok === false ? 'error' : 'success'}
        role={result?.ok === false ? 'alert' : 'status'}
        hidden={!result}
      >
        <span data-part="message">{result?.text}</span>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">{words.person}</th>
            <th scope="col">{words.role}</th>
            {mayChange && <th scope="col">{words.actions}</th>}
          </tr>
        </thead>
        <tbody>
          {people.map(({ userId, role, name, email, gone }) => {
            const called = name ?? email ?? userId
            const chosen = picked[userId] ?? role
            return (
              <tr key={userId}>
                <th scope="row">
                  {called}
                  {userId === me && ` (${words.you})`}
                  {name && email && <div>{email}</div>}
                  {gone && <div>{words.noAccount}</div>}
                </th>
                <td>
                  {mayChange ? (
                    <select
                      aria-label={`${words.role}: ${called}`}
                      value={chosen}
                      disabled={!ready}
                      onChange={event => setPicked({ ...picked, [userId]: event.target.value as Role })}
                    >
                      {Object.entries(roleNames).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    roleNames[role]
                  )}
                </td>
                {mayChange && (
                  <td>
                    <button
                      type="button"
                      className="auk-button"
                      aria-label={`${words.save}: ${called}`}
                      aria-disabled={busy || !ready || chosen === role || undefined}
                      onClick={() => {
                        if (chosen !== role)
                          void change('PUT', { userId, role: chosen }, words.saved, () => {
                            setPeople(all => all.map(p => (p.userId === userId ? { ...p, role: chosen } : p)))
                          })
                      }}
                    >
                      {words.save}
                    </button>{' '}
                    {gone && (
                      <button
                        type="button"
                        className="auk-button"
                        data-variant="destructive"
                        aria-label={`${words.remove}: ${called}`}
                        aria-disabled={busy || !ready || undefined}
                        onClick={() =>
                          void change('DELETE', { userId }, words.removed, () => {
                            setPeople(all => all.filter(p => p.userId !== userId))
                          })
                        }
                      >
                        {words.remove}
                      </button>
                    )}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}
