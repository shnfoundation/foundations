---
pr: 19
title: Extras can be turned on for one live site only
url: https://github.com/shnfoundation/foundations/pull/19
merged: 2026-12-31
commit: 362cf7875b6254fee4060b572f4aaad1ea63c0a8
steps: none
agent_minutes: 30
person_minutes: not recorded
time_basis: estimated
---

# Extras can be turned on for one live site only

## In short

A live site can now turn on extras, such as sign-in or email, from its hosting settings. The settings file in the code stays all off, so every new copy still starts simple.

## Why we did it

Foundations' own website shares its code with the template that others copy. Turning an extra on in `site.config.ts` would have turned it on for every new copy too. This lets one live copy run sign-in, a database and email without changing what others start with.

## How it was built

1. **Use one variable.** The host holds `SITE_SWITCHES`, a list of `name=value` pairs such as `auth=clerk,database=supabase`. When it is not set, nothing changes.
2. **Lay it over the settings file.** Notice that an empty value goes straight to the usual check, and only the names on a short list are accepted.

From [`src/core/config/env.ts`](https://github.com/shnfoundation/foundations/blob/362cf7875b6254fee4060b572f4aaad1ea63c0a8/src/core/config/env.ts#L66-L72):

```ts
export function readSite(config: unknown, values: Values): Site {
  const set = values[SWITCHES]?.trim()
  if (!set) return checkSite(config)
  const own = config as Record<string, unknown>
  const changed: Record<string, unknown> = { ...own }
  const problems: string[] = []
  const allowed = [...adapterKinds, 'pwa', 'admin', 'contact.email']
```

3. **Check the result like any settings file.** A wrong name or value stops the build and says which. The combined settings then pass through the same rules as `site.config.ts`, and every extra that is on still needs its keys.

From [`src/core/config/env.ts`](https://github.com/shnfoundation/foundations/blob/362cf7875b6254fee4060b572f4aaad1ea63c0a8/src/core/config/env.ts#L88-L94):

```ts
    const kind = adapterKinds.find(k => k === key)
    const choices = ['false', ...(kind ? Object.keys(providers[kind]) : ['true'])]
    if (choices.includes(value)) changed[key] = value === 'false' ? false : value === 'true' ? true : value
    else problems.push(`${key} is "${value}", but it must be ${choices.join(' or ')}`)
  }
  if (problems.length) throw new SettingsError(problems, SWITCHES)
  return checkSite(changed, `site.config.ts and ${SWITCHES}`)
```

4. **Say what GitHub cannot do.** A release runs on GitHub, which does not see the host's variables. So when a release holds database changes, it lists them for a person to apply by hand.

From [`scripts/release.ts`](https://github.com/shnfoundation/foundations/blob/362cf7875b6254fee4060b572f4aaad1ea63c0a8/scripts/release.ts#L54-L58):

```ts
  // This runs on GitHub, which does not see the host's SITE_SWITCHES.
  if (!config.database && next.migrations.length)
    say(
      `**Database changes that are not applied for you**\n\n${next.migrations.map(m => `- ${m}`).join('\n')}\n\nIf your database is switched on with SITE_SWITCHES, run these by hand in your real database before you release, and record each one. See docs/guides/turn-on-features.md, "Turn on for one site only".\n`,
    )
```

## Decisions

- **One variable with `name=value` pairs.** Turned down: not recorded. Why: not recorded.
- **`contact.email` may be set in it too.** Why: email can then be on without an address in the template.
- **The variable is read the same way in development and in a build.** Turned down: reading it by development mode, which a review suggested. Why: it is meant for a host's settings or a `.env` file, and both work either way.

## What went wrong

The release script cannot see the host's variables, so it can only say what to run by hand. The guide also tells people to record each change they apply, or a later release would run it again and fail. A review found that the changelog line was missing, and it was added. One test of whole-site builds lost a connection on its first run and passed on the second.

## Try it yourself

In a copy of this repository, after `npm ci`, misspell a provider on purpose:

```bash
SITE_SWITCHES=auth=clrk npm run status
```

It says that `auth` is "clrk", but must be `false` or `clerk`. Then try `SITE_SWITCHES=pwa=true npm run status`: "Install on a phone" shows as on, and `site.config.ts` has not changed.

## For developers

- [Pull request 19](https://github.com/shnfoundation/foundations/pull/19)
- **Time:** about half an hour, estimated. The notes do not say how it splits between the agent and people, so it is recorded here as agent time.
- [`src/core/config/env.ts`](https://github.com/shnfoundation/foundations/blob/362cf7875b6254fee4060b572f4aaad1ea63c0a8/src/core/config/env.ts) has `readSite`. The guide is "Turn on for one site only" in [`docs/guides/turn-on-features.md`](https://github.com/shnfoundation/foundations/blob/362cf7875b6254fee4060b572f4aaad1ea63c0a8/docs/guides/turn-on-features.md).
- Tests: `tests/foundation/settings.test.ts` and `tests/foundation/switches.builds.test.ts`. The database path was not changed.

## Video idea

- **Worth a video:** yes
- **The one idea:** one shared codebase, and one live site with more turned on
- **Opening:** you want sign-in on your own site without giving it to everyone who copies your code
- **Show:** the settings file all off, the one variable in the host, and the build stopping on a misspelled value
- **Facts it may use:** only from this entry
