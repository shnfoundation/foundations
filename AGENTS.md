# Agent instructions

This is a website built with Foundations, or Foundations itself. `foundations.json` lists the files that belong to Foundations. Everything else belongs to the site.

## Find the right skill

| They want to                                            | Skill              |
| ------------------------------------------------------- | ------------------ |
| Set up a new copy                                       | `site-setup`       |
| Change colours, font or icon                            | `customize-design` |
| Make or change a page                                   | `build-pages`      |
| Change hours, menu or words, or write a post            | `manage-site`      |
| Turn sign-in, a contact form or another extra on or off | `turn-on-features` |
| Put changes live, or go back                            | `release-site`     |
| Get a newer version                                     | `upgrade-site`     |

The skills are in `.claude/skills/`. The same steps for people are in `docs/guides/`.

## In a site

- Change `site.config.ts`, `src/site/`, `src/content/`, `src/pages/` and `public/`. Do not change files that belong to Foundations: the next upgrade would clash.
- Talk in plain words. The person may not be a developer.
- Never make up facts about the organization.
- Never ask for a key in chat, and never print one. `npm run status` says what is missing without showing it.
- Ask before you release, merge or delete.

## In the code

- Read `docs/architecture.md` first.
- `npm run check` must pass. After a change to how pages look or work, run `npm run test:ui` too. After a change to how settings, providers or features work, run `npm run test:builds`. That one is for Foundations itself: it expects Foundations' own content, so it fails in a site. After a change to sign-in, the database or its releases, run `npm run test:database`. It needs Docker and the Supabase command line.
- After a change to a section, run `npm run sections`. After a new file in `supabase/migrations/`, run `node scripts/setup-sql.ts`. After a change to `src/content.config.ts`, run `npm run content:check -- --update-spec`.
- In Foundations itself, never turn extras on in `site.config.ts`: a deployed site uses the `SITE_SWITCHES` variable, and each extra still needs its keys. See "Turn on for one site only" in `docs/guides/turn-on-features.md`.
- TypeScript is strict. No `any`.
- With every switch off a page sends at most 12 KB of styles and 10 KB of scripts, compressed. A test checks it.
- Words on the page come from content, `site.config.ts` or `src/content/words.json`, never from a component.
- In Foundations itself, every pull request adds a line in plain words under **Unreleased** in `CHANGELOG.md`, newest first, ending with its number, such as `(#12)`. A check asks for it. Add the line before the last push, once the pull request has its number.
- In Foundations itself, the live site, `foundations.shninc.dev`, is hidden from search engines on purpose until Shawn launches it, so do not remove the tag or report it as a fault. Removing it is a launch step that Shawn decides.
- In Foundations itself, write the company name as "SHN Inc." (pronounced S-H-N Inc.); keep domains, repository names and identifiers as they are.

## After a pull request merges

Document it with the `build-story` skill (`.claude/skills/build-story/SKILL.md`). It turns the pull request's Build notes, code and review into a Markdown guide in `docs/case-study/`. In Foundations itself, every merged pull request gets an entry, without waiting to be asked. The session that merged it writes it, or the next one that works here. Several can share one pull request. The only ones that get no entry are the build story's own, labelled `build-story`. Do not write entries on a feature branch, and merging them still needs Shawn's yes. The usage guide for people is `docs/case-study/README.md`.
