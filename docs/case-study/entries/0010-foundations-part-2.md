---
pr: 10
title: Sign-in, a contact form and other extras, each off until a site wants it
url: https://github.com/shnfoundation/foundations/pull/10
merged: 2026-12-31
commit: 98a06c3c5b337b2bd251614636b3fdbd4630f5a5
steps: part 2, steps 1 to 12 (8 finished when it merged)
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# Sign-in, a contact form and other extras, each off until a site wants it

## In short

A Foundations site can now have sign-in with roles, a contact form, error reports and installing on a phone. Each one is turned on in the settings file, and an extra that is off is left out of the site completely. A small organization can stay simple until it needs more.

## Why we did it

[Pull request 5](https://github.com/shnfoundation/foundations/pull/5) made the switches, with nothing behind them. Some organizations need a staff page or a way to receive messages.

The old template showed what to avoid. Its error reports lost the error message, its admin page did not check anyone's role, and it kept two copies of each user.

## How it was built

The most useful idea here is that the database decides who may do what.

1. **Keep as little as possible.** Clerk, the sign-in service, keeps names and email addresses. Supabase, the database, keeps only each person's ID, role and the date it was made.
2. **Let nobody change the table directly.** Notice that there is a rule for reading rows and none for changing them. The only way in is through a few functions that check who is asking.

From [`supabase/migrations/20261230120000_foundations_profiles.sql`](https://github.com/shnfoundation/foundations/blob/98a06c3c5b337b2bd251614636b3fdbd4630f5a5/supabase/migrations/20261230120000_foundations_profiles.sql#L25-L34):

```sql
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- There is no rule for adding, changing or removing a row, so nobody can, except through the functions below.
create policy "People read their own row, and admins read every row"
  on public.profiles for select to authenticated
  using (
    user_id = (select auth.jwt() ->> 'sub')
    or (select foundations.my_role()) in ('admin', 'super_admin')
  );
```

3. **Give the site no master key.** Every request runs as the signed-in person. The site even refuses the key that could do everything.

From [`src/adapters/database/supabase/provider.ts`](https://github.com/shnfoundation/foundations/blob/98a06c3c5b337b2bd251614636b3fdbd4630f5a5/src/adapters/database/supabase/provider.ts#L6-L13):

```ts
    // Neither is a secret: the database decides what each person may do. So the build can check both.
    SUPABASE_URL: envField.string({ context: 'server', access: 'public', url: true }),
    // The other kind of key, sb_secret_, may do anything. This refuses it.
    SUPABASE_PUBLISHABLE_KEY: envField.string({
      context: 'server',
      access: 'public',
      startsWith: 'sb_publishable_',
    }),
```

4. **When in doubt, say no.** If the database cannot be reached, a protected page refuses instead of opening.

From [`src/middleware.ts`](https://github.com/shnfoundation/foundations/blob/98a06c3c5b337b2bd251614636b3fdbd4630f5a5/src/middleware.ts#L86-L98):

```ts
  try {
    const { role } = await database.getProfile(session)
    const least = roles.indexOf(needed)
    if (least < 0 || roles.indexOf(role) < least) return new Response(words.noAccess, { status: 403 })
  } catch (error) {
    logging.log({
      level: 'error',
      message: 'could not check what someone may do',
      error,
      ...(requestId ? { requestId } : {}),
    })
    return new Response(words.pageUnavailable, { status: 503 })
  }
```

5. **Change the database before the site.** A database change is checked on its pull request, applied to a test database after merging, and applied to the real one just before a release. If that fails, the old site stays up.

From [`scripts/release.ts`](https://github.com/shnfoundation/foundations/blob/98a06c3c5b337b2bd251614636b3fdbd4630f5a5/scripts/release.ts#L87-L92):

```ts
  // The database goes first, so the new site never meets an old one. If this fails, the old site stays.
  if (database) {
    const applied = apply(site, database)
    if (applied.length) say(`The real database now has: ${applied.join(', ')}`)
  }
  return confirm(release(site, next, day))
```

The other extras follow the same pattern. The contact form is plain HTML, so it works without scripts. It has a hidden trap field, size limits and a limit on how often one visitor can send. Error reports have keys, passwords and email addresses removed before they are sent, and each carries a number a visitor can quote. A site installed on a phone keeps the pages you opened for when there is no connection, and never keeps a page made for one person.

## Decisions

- **Roles live in the database, and sign-in stays with Clerk.** Turned down: copying users into the database, as the old template did. Why: no webhook or syncing is needed, and no name or email is copied.
- **No all-powerful key in the site.** Why: every request then runs as a person, and database rules decide what they can do.
- **Phone icons are made from the site's own `favicon.svg`.** Turned down: drawing text. Why: that depends on fonts the host may not have.
- **The Supabase GitHub action is pinned to one exact version.** Why: it runs beside database passwords.
- **A site's first release always checks the real database.** Why: its `production` branch starts as a copy of `main`, so comparing the two would show no change.
- **Turning phone install off needs no separate removal script.** Turned down: shipping a second small one, as planned. Each installed copy now reads `version.json` and removes itself.
- **A page made on request is finished before it is sent.** Why: an error in any part of it is then recorded, and the visitor gets its number.

## What went wrong

- **Choices could be lost on a slow connection.** Clerk's package holds back every React component until Clerk's own script loads. The staff page's controls now wait until they work.

From [`src/features/admin/People.tsx`](https://github.com/shnfoundation/foundations/blob/98a06c3c5b337b2bd251614636b3fdbd4630f5a5/src/features/admin/People.tsx#L37-L41):

```tsx
  // Until this script runs, a choice or a press would be lost without a word.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
  }, [])
```

- **The phone worker could save files again after it was told to leave.** It now notes that it is leaving and stops saving.
- **A submit button did nothing**, because its type was written into the page twice.
- **One very long address could keep the log cleaner busy for 15 seconds.** Each repeated part of its search patterns now has a limit.
- **Some messages could not be translated.** A review found a fixed English message for a failed page, against the project's own rule. All four such messages moved to `src/content/words.json`, with tests that failed before the change.

Tests or a fresh review found the first four, and each now has a test.

Not everything was proven when it merged:

- Database changes had not reached real test and live projects.
- Installing on an iPhone had not been tried. The description said this had to pass before merging. It passed on an Android phone; why it merged without the iPhone test was not recorded.
- A fresh agent session had not tried turning on sign-in from the new skill.
- The two trial sites had not been made.

## Try it yourself

In a copy of this repository at this version, run:

```bash
npm ci
npm run status
```

You should see every extra listed, and no key printed. Then set `auth: 'clerk'` in `site.config.ts` without adding keys, and run `npm run build`. The build should stop and name both missing keys.

## For developers

- [Pull request 10](https://github.com/shnfoundation/foundations/pull/10), which refers to [issue 2](https://github.com/shnfoundation/foundations/issues/2)
- [The part 2 blueprint](https://github.com/shnfoundation/foundations/blob/98a06c3c5b337b2bd251614636b3fdbd4630f5a5/docs/devrelay/2026-12-29-foundations-part-2-blueprint.md) gives the reason each open step is blocked.
- [`docs/guides/turn-on-features.md`](https://github.com/shnfoundation/foundations/blob/98a06c3c5b337b2bd251614636b3fdbd4630f5a5/docs/guides/turn-on-features.md) is what a person follows.
- **Tests when it merged:** 221 fast, 22 page, 34 whole-site builds and 48 on local Supabase databases. Clerk, Axiom and Resend were stand-ins in these.
- **Tried by hand:** sign-in and roles with test projects, a test error found in Axiom, and a contact message delivered by Resend to a real mailbox.
- **Cost of sign-in:** on a signed-out first visit to the home page, Clerk's own scripts added 412,914 bytes as sent over the network, measured with a development project on a local server. The site's own scripts were 13,317 bytes compressed with every switch on.
- **Time:** agent time and people's time were not measured. The work was done on 2026-12-29 and 2026-12-30.
- **Version:** the files say 1.1.0, with no tag or release, so sites were not offered it as an upgrade.
- **Known limits:** if Clerk's script is blocked or down, the staff page's controls may stay disabled. The contact form's limit counts on one server only.

## Video idea

- **Worth a video:** yes
- **The one idea:** let the database decide who may do what, so the website holds no master key
- **Opening:** your website has a staff page, and you are not sure what stops the wrong person
- **Show:** the switches, a member being refused the staff page, and the rule in the database
- **Facts it may use:** only from this entry
