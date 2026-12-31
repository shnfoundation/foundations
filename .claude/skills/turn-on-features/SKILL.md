---
name: turn-on-features
description: Turns an extra on or off in a Foundations site - sign-in with roles, a database, error reports, a contact form that sends email, install on a phone, or staff screens - and says which accounts and keys it needs. Use for "turn on sign-in", "let people log in", "add a contact form", "make it installable", "turn on error reports" or "turn off email".
license: MIT
---

# Turn on an extra

`docs/guides/turn-on-features.md` has every step for people: what each extra needs, where its keys are and where they go. Read the part for what they asked. You change the settings and check. They make the accounts and put in the keys.

**Never ask for a key, and never read or print `.env`.** If they paste a key in chat, tell them to replace it. `npm run status` says whether each key is there without showing it.

## Switch and keys

A feature needs both its switch and its keys. Keys alone turn nothing on.

**First find out which switch to use.** A site with its own copy of the code changes `site.config.ts`. A site that shares the template's code (this repository is Foundations itself, `shnfoundation/foundations`) is switched on with the `SITE_SWITCHES` variable in its host's settings, **never** by editing `site.config.ts`: the template stays all off, because every new copy starts from it. If they ask to turn features on there, explain this before you do anything, then follow "Turn on for one site only" in the guide.

## Steps

1. **See what is there.** `npm run status`.
2. **Say what it means,** before you change anything: what visitors will see, which accounts it needs, and that those services have their own prices. Staff screens and roles need sign-in and a database together. Ask whether to go on.
3. **Change the switch** in `site.config.ts`, or in `SITE_SWITCHES` for a site that shares the template's code, and nothing else:

   | They want          | Setting                                                               |
   | ------------------ | --------------------------------------------------------------------- |
   | Sign-in and roles  | `auth: 'clerk'`, `database: 'supabase'`                               |
   | Staff screens      | `admin: true` as well                                                 |
   | Error reports      | `logging: 'axiom'`                                                    |
   | A contact form     | `email: 'resend'`, and `contact.email` must be set: messages go there |
   | Install on a phone | `pwa: true`, no account and no key                                    |

4. **Give them their part of the guide,** one step at a time. Wait until they say each is done. If there is no `.env` yet, copy `.env.example` to it; they fill it in.
5. **Check.** `npm run status` must say that nothing is missing. Then `npm run check`, and `npm run dev` to try it.
6. **Try it with them:**
   - Sign-in: they sign up, open `/account/`, and run the line shown there in Supabase to become the first super admin. A second person must be refused at `/admin/`.
   - Contact form: they send a message, and it arrives.
   - Error reports: a visit shows up in Axiom.
   - Phone: they open the address on a phone, install it, and open it again in airplane mode.
7. **With a database,** if `.github/workflows/migrations.yml` is missing, copy it and `release.yml` from `scripts/site-files/workflows/`. If they changed `release.yml` themselves, add only its `secrets:` part. Then they do "Database changes" in the guide.
8. **Before it goes live,** the keys must also be in Netlify, or the build stops and names them. Then use the `release-site` skill.

## Turn one off

Set it to `false`, and take out `admin: true` when sign-in or the database goes. Nothing of it is left in the site. Accounts, their data and the keys in Netlify stay until the person removes them. A phone that installed the site removes its saved copy on its next visit.

## Never

- Do not put a key in `site.config.ts`, in a commit, or in a command.
- Do not use Supabase's secret key. The site refuses it.
- Do not make someone a super admin yourself, or change a file in `supabase/migrations/` that was already applied.
