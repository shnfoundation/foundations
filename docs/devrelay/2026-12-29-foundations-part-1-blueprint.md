---
status: in-progress
branch: feat/foundations-part-1
type: feature
priority: High
difficulty: High
due: 2027-01-05
part: 1 of 2
created: 2026-12-29
updated: 2027-01-02
repo: shnfoundation/foundations
issue: https://github.com/shnfoundation/foundations/issues/1
artifact: 94196606-2ad2-4d90-8198-bfba77e817db
published: 2b9d1de98b70
---

# Blueprint: Foundations part 1, a static site anyone can launch

**View:** [published page](https://claude.ai/artifact/KHha5U8eHt8mgbigy9EK7p)

**Issue:** [#1](https://github.com/shnfoundation/foundations/issues/1)

## Objective

A small nonprofit or business, with or without a developer, can put a fast, accessible site online from Foundations by talking to an agent, and can take later Astro and Foundations updates without rebuilding it. Done when: a new site made from the template goes live as a static site with no database and no keys, and `npm run upgrade` moves it to the next Foundations release with its own content and branding untouched.

## Parts

- **Part 1:** Launch a static site (this part).
- **Part 2:** [Add sign-in, data and extras](https://claude.ai/artifact/QzsDGFNjkMfZS4edod6ymB), in `docs/devrelay/2026-12-29-foundations-part-2-blueprint.md`. Waits for part 1.

## Context

Foundations replaces `shawn-sandy/astro-basics` as the base for new sites, starting with SHNINC.AI and Say Hello Neighbor. It starts from a fresh install of the latest Astro. The design comes across; the data, sign-in, settings and logging code is rewritten.

What the old template looks like today (commit `6a96e3a`, built and measured 2026-12-29 without Clerk keys):

- **Rendering:** Every page is built on request unless it opts out (`output: 'server'`).
- **Home page CSS:** 30 KB compressed, 161 KB raw.
- **About page JavaScript:** 64 KB compressed.
- **Type errors:** 102, and the CI check does not block.
- **Unit tests:** 28 of 547 fail, and the CI check does not block.
- **`/docs`:** Returns a 500 error.
- **Turso:** Gone from the running code; still named in about 30 documents and tests.

Problem to leave behind: **Updates reach nobody.** Dependabot is set to zero pull requests, and a site made from the template has no way to receive later fixes.

Constraints:

- Astro 7.4.9 and later need Node 22.23.4 or newer. Astro is at 7.5.4 today; use whatever is latest when step 2 runs.
- Netlify's one-click deploy button only works with a public repository ([Netlify docs](https://docs.netlify.com/deploy/create-deploys)).
- TypeScript is strict everywhere, with no `any` in exported types.

Risks:

- **Swapping adapters at build time is the least proven part.** Step 5 proves it before any other lane starts.
- **Auk is at 0.1.0** and may change before 1.0 (planned for January 25, 2027). Record the version used and rebuild from 1.0 as an ordinary update. Foundations and Auk are built side by side: anything missing or awkward in Auk becomes an issue in `shawn-sandy/auk`, linked from the pull request, and Foundations uses plain HTML until it lands.

## Decisions

- **Name and home:** `shnfoundation/foundations`, public, under the MIT license. The one-click button needs a public repository, and other organizations need to reach later releases.
- **Everything optional is off by default.** "Off" means the code is not in the build, not just hidden, so a static site carries no cost for features it does not use.
- **Static by default.** Pages are built ahead of time. Only pages that need a session, and form endpoints, run on a server. With every switch off the site needs no server at all.
- **Adapters live in the core app, in folders,** not as published Astro plugins. They can become plugins once two or three sites show which parts are reused.
- **The due date, Tuesday, January 5, 2027, is SHNINC.AI's soft launch.** It covers this part and that site's three pages. It replaces December 31, and it is a target: part 2 has no date.
- **SHNINC.AI waits for the static part** (this part) and is the first real site on Foundations. The old template's Astro update (`shawn-sandy/astro-basics` issue 394) is dropped.
- **Left out of version 1:** the organizations page, text-to-speech and Storybook. Any of them can come back later as a switch.
- **Fresh Astro, not a copy,** because the old settings, patches and workarounds are what we want to lose.
- **One small local Astro hook** in `src/core/routes.ts` adds pages for features that are on. Astro has no other way to leave a page out of the build. Nothing is published or versioned separately.
- **No Starlight anywhere.** It is heavy and hard to customize. Guides ship as plain markdown files, and a lighter docs feature is separate work.
- **Astro for the core, React where a page needs it.** Layouts, cards, menus and content pages are Astro. The account and admin screens, and any rich form a site adds, are React. React has no switch, because Astro sends it only to pages with an interactive React component. No core component is built in both.
- **Content is ready for agents from the start.** All words live in plain files with strict schemas, so a content management agent works on them as easily as a person. Agents publish through a pull request, with no new login, key or endpoint, and that works on a static site too.
- **Setting up and running a site is agent-driven from version 1.** People describe what they want, and an agent builds it from known sections and settings. The skills are plain files that any agent can follow, and everything they do can also be done by hand.
- **AI features for a site's visitors come later and need no rework.** They will be one more adapter, `ai`, off by default, with the key kept on the server. Nothing for it is built now.
- **Components are rebuilt with Auk.** Where Auk has no matching component, use plain HTML and say so in the pull request.
- **Plain CSS replaces SCSS,** because Auk ships plain CSS and it removes a build step.
- **Core files and site files are kept apart.** Upgrades only change core files. This boundary is what makes upgrades safe.
- **A site has its own place to extend Astro,** `src/site/astro.ts`, for extra integrations, settings and environment variables. Without it a site would have to edit a core file and every upgrade would conflict.
- **A site's workflow files stay tiny and call the shared ones in Foundations.** GitHub does not let a workflow's built-in token change workflow files, so an automatic upgrade could never update a full copy. This works because Foundations is public.
- **Sites get Astro through Foundations releases,** each tested with one set of versions. A developer can still move Astro ahead alone.
- **One pull request per lane,** plus one for the final steps. `foundation` merges first. `ui` and `releases` are then built at the same time, and `agents` follows `ui`. Part 2 can start as soon as this part is merged.
- **The rebuild is recorded for a portfolio case study.** The numbers and screenshots are part of this work; writing the case study is not. Report every number as measured, also one that got worse.
- **Local, then staging, then production.** This is the flow already proven on Serve513: test on your own machine, let real people try it on staging, then release. It is on by default, because it teaches people to test before they publish. Two things change from Serve513: one Netlify site serves both addresses instead of two, and one button does the release instead of a list of commands.
- **Features plug in the same way whether they are built in or added on.** That leaves room for a donation layer and a shop later, including paid ones kept in a private repository. Foundations stays free and complete without them, and never contains a paid add-on's code. An add-on updates on its own schedule.
- **Every pull request carries build notes,** in four short lines: time (started, finished, and hands-on time for the agent and for Shawn, marked as measured or estimated), challenges and how each was solved, decisions made and why, and anything that changed from this plan. They are written while the work is fresh and are the source for the case study. They are public, so they hold no keys, private names or account details.
- **Contract tests first.** Each adapter kind has one shared test suite, written before the adapter. Every current and future adapter must pass it.

Core and site files:

- **Foundations:** `src/core/**`, `src/adapters/**`, `src/features/**`, `src/middleware.ts`, `scripts/**`, `netlify.toml`, `supabase/migrations/*_foundations_*.sql`, `astro.config.ts`. On upgrade: updated.
- **The site:** `site.config.ts`, `src/site/**`, `src/pages/**`, `src/content/**`, `src/content.config.ts`, `public/**`, `cms-publish.json`, its own database migrations. On upgrade: never touched.
- **Shared:** `package.json`. On upgrade: only the packages and scripts Foundations owns change.

## Files

- `site.config.ts` (new) — the one settings file: name, address, menu, contact details and switches
- `astro.config.ts` (new) — reads the switches; adds only what is on
- `foundations.json` (new) — the installed release and the list of core files
- `src/core/config/` (new) — settings types and environment variable rules
- `src/core/routes.ts` (new) — adds pages for features that are on
- `src/core/ui/` (new) — layouts, components and base styles
- `src/adapters/{auth,database,logging,email}/` (new) — one contract each, plus an empty `none` version
- `src/site/brand.css` (new) — the colours, fonts and corners a site changes
- `cms-publish.json` (new) — tells cm-agent what content the site has and how to publish it
- `netlify.toml`, `.github/workflows/release.yml` (new) — staging and production, and the Release action
- `scripts/upgrade.ts`, `scripts/status.ts` (new) — take a release; show what is on and what is missing
- `.claude/skills/{site-setup,customize-design,upgrade-site,build-pages,manage-site,release-site}/` (new) — plain-language guides an agent follows with a non-developer

## Developer Handoff

### Before starting

- [x] Create `shnfoundation/foundations` as a public repository with an empty `main` branch, or tell the agent to create it. Why you: it is a new repository in your organization. Blocks: step 1. Confirm: say "the repo is ready".
- [x] Install Node 22.23.4 or later. Why you: installers need your password. Blocks: step 1. Confirm: `node -v` shows it.
- [x] Connect the repository to a Netlify site and set its production branch to `production`. Why you: the Netlify account is yours. Blocks: step 16. Confirm: say "Netlify is connected".

### Before merging

- [x] Open the preview on a real phone in light and dark. Why you: the design is your call. Blocks: the merge of the `ui` lane. Confirm: it looks like the current design and the menu is comfortable to use.
- [ ] Ask one person who is not a developer to follow the setup guide while you watch and stay quiet. Why you: only a real person shows where the words fail. Confirm: they reach a live site, and every place they got stuck is written down.
  Checked 2027-01-02: no record that this was done. The `ui` work has merged since.

### After merge

- [ ] Mark the repository as a template and publish release `v1.0.0`. Why you: only you may publish. Confirm: the "Use this template" button and the release both show.
  Checked 2027-01-02: not a template, no tags and no releases. The package version was set to 0.1.0 in [pull request 30](https://github.com/shnfoundation/foundations/pull/30), as the first release, so `v1.0.0` here may no longer fit. The wording is unchanged until Shawn decides.
- [ ] Put a notice on `astro-basics` that points to Foundations. Why you: it changes a public repository's front page. Confirm: the README opens with the notice.
  Checked 2027-01-02: the [`astro-basics` README](https://github.com/shawn-sandy/astro-basics#readme) does not mention Foundations.

## Steps

### Lane: foundation (owns: package.json, package-lock.json, .nvmrc, .npmrc, .gitignore, .env.example, tsconfig.json, eslint.config.js, vitest.config.ts, playwright.config.ts, astro.config.ts, site.config.ts, foundations.json, .github/workflows/ci.yml, .github/pull_request_template.md, src/env.d.ts, src/middleware.ts, src/core/config/**, src/core/routes.ts, src/adapters/*/contract.ts, src/adapters/*/contract.suite.ts, src/adapters/*/none/**, tests/foundation/**, docs/case-study/**)

1. [x] Record the "before" numbers from the old template, pinned at commit `6a96e3a`, in `docs/case-study/before.md`: Lighthouse phone scores (middle of three runs), CSS and JavaScript sent per page, build time, package count, type errors and failing tests, for the home, about, blog and one post page. Add screenshots of each in light and dark at phone and desktop width, and the script that measured them. Why: moves "before and after numbers"; measuring both sites with one script is what makes the comparison fair. Verify: running the script again on the same commit gives the same sizes and counts, and Lighthouse scores within 5 points.
2. [x] Create the project with the official Astro installer's minimal template at the latest version, then add strict TypeScript, the official React integration, ESLint, Prettier, Vitest, Playwright, and every package and script name the later lanes of this part need. Why: moves "`npm run check` exits 0"; later lanes must not edit `package.json`. Verify: `npm ci` passes with no `legacy-peer-deps` and no patches, and `npm run check` (types, lint, unit tests, build) exits 0.
3. [x] Write `site.config.ts` and its types in `src/core/config/`, holding the site's name, address, menu, contact details and the switches: `auth`, `database`, `logging` and `email` are each `false` or a provider name, and `pwa` is on or off. Why: moves "changes only `site.config.ts` and `src/site/brand.css`". Verify: a misspelled provider or a missing name fails `npm run check` with a message that names the setting.
4. [x] Define environment variables with Astro's typed `env.schema`, built from the switches, and treat an untouched `YOUR_...` placeholder as missing. Why: moves "builds with no `.env` file", and part 2 relies on it for "a switch that is on without its keys fails the build". Verify: with a test provider on and its keys missing, the build stops and names each one; with every switch off it builds with no `.env` file.
5. [x] Write the four adapter contracts, their shared test suites and the `none` versions, and have `astro.config.ts` point `#auth`, `#database`, `#logging` and `#email` at the chosen provider's folder at build time. Why: moves "a new adapter needs only its own folder", and proves the riskiest idea first. Verify: with a throwaway second provider, switching it on puts a marker string in `dist/`, switching it off removes it, and types pass both ways; then delete the throwaway.
6. [x] Add `src/core/routes.ts` to register a feature's pages only when its switches are on, and a server adapter only when some page needs one, and merge anything the site adds in `src/site/astro.ts`. Each feature describes itself in one small file: its pages, form endpoints, the switches it needs, its settings and keys, menu items, page sections and database changes. Accept that same file from a package outside this repository, public or private. Refuse `admin` or roles without both sign-in and a database. Why: moves "goes live as a static site with no database and no keys". Verify: with every switch off, `dist/` holds only static files and `/account` is a 404; an integration added in `src/site/astro.ts` runs; a throwaway feature kept in a separate package adds a page, a setting and a page section when installed, and leaves nothing behind when removed; `auth: false` with an admin page asked for fails the build and says why.
7. Write `src/middleware.ts` (request ID, sign-in adapter, logging) and `ci.yml`, with every check blocking and the build run with all switches off. Add `.github/pull_request_template.md` with a Build notes section, and a CI check that fails when a pull request leaves it empty (automatic update pull requests are exempt). Why: moves "every check in CI blocks a merge". Verify: a deliberate type error, a failing test and a lint error each turn CI red on a test branch, and so does a pull request with empty build notes.
   Blocked: checked 2027-01-02. On GitHub a lint error ([run 52638959779](https://github.com/shnfoundation/foundations/actions/runs/52638959779)), a failing test ([run 52852604544](https://github.com/shnfoundation/foundations/actions/runs/52852604544)) and empty build notes ([run 52638959807](https://github.com/shnfoundation/foundations/actions/runs/52638959807)) each turned a check red, on ordinary branches. A type error has only been tried on this computer, and no test branch was made to break each one on purpose.

### Lane: ui (owns: src/core/ui/**, src/site/**, src/pages/**, src/content/**, src/content.config.ts, public/**, DESIGN.md, tests/ui/**; after: foundation)

8. [x] Bring the design over as plain CSS: the seven colours in both themes, type, spacing and corners in `src/core/ui/styles/`, with the values a site changes in `src/site/brand.css`, and copy `DESIGN.md` and the Inter font. Leave out the old sky-blue and grey families and the 3,756-line utility file. Why: moves "looks like the current design". Verify: a test reads the computed value of all seven colours in light, dark and system themes and matches the old template's.
9. [x] Connect Auk's colour and shape roles to those tokens with the `ui-theme` skill, using the darker status colours for text in light mode and lighter ones in dark mode. Why: moves "no accessibility violations"; the old bright status colours are too pale to read as text. Verify: a script measures every text and background pair in both themes at 4.5:1 or better.
10. [x] Build the page shell (layout, header, footer, skip link, theme toggle, phone menu using Auk's popover) with a slot for the account menu that `#auth` fills. Why: moves "works by keyboard and at 320 pixels wide". Verify: Playwright opens, uses and closes the menu by keyboard, the theme choice survives a reload with no flash, and a page with no title shows the site's name.
11. [x] Rebuild the content components with Auk's box, button and alert, and the page sections made from them (hero, text, text with image, cards, call to action, questions and answers, opening hours, latest posts, contact). Give every section typed options and a one-line description in a generated list that agents read. The components: hero, feature cards, post list, tags, pagination, breadcrumbs, table of contents, image and video embed. Why: moves "looks like the current design". Verify: each renders on a test page with every option, and the pull request lists which used Auk and which are plain HTML.
12. [x] Build the starter pages with sample content: home, about, contact (showing the details in `site.config.ts`), blog and post, tags, general pages, 404, RSS and sitemap. Keep every word a site would change in `src/content/`, including the home and about page text, never inside a page's code. Write each page as one MDX file that places sections by name, so a new page is a new content file and never new code. Include a `blank` start with one empty home page, beside the sample one. Give each content type a strict schema with flat fields and a short description on each, because cm-agent cannot map nested fields. Why: moves "goes live as a static site with no database and no keys". Verify: a crawl of the built site finds no broken internal links, no 500s and valid RSS, drafts never appear, and changing only a file in `src/content/` changes the home page, and adding one creates a new page at its own address.
13. [x] Add the page weight and accessibility checks to `tests/ui/`, including the old rule that the accent colour appears only on things a visitor can use. Why: moves the page weight and accessibility criteria. Verify: the tests pass, and adding a 50 KB script or an image without alt text makes them fail.

### Lane: releases (owns: .github/workflows/release.yml, netlify.toml, tests/releases/**, scripts/upgrade.ts, scripts/lib/**, .github/workflows/upgrade.yml, .github/workflows/astro-latest.yml, .github/dependabot.yml, tests/upgrades/**; after: foundation)

14. [x] Write `npm run upgrade`: refuse if there is unsaved work, make a branch, fetch the next Foundations release, merge each core file against the release the site started from, update only the packages Foundations owns, then run `npm run check`. Never open site files. Why: moves "leaves every site file byte for byte the same". Verify: on a sample site moved between two test releases, site files are unchanged, an edited core file merges or is listed as a conflict, new database migrations are listed, and a failed check leaves the original branch untouched.
15. Add two scheduled workflows, written so that a site holds only a short file that calls the shared version in Foundations. In a site, `upgrade.yml` runs the upgrade and its checks, then opens a pull request, or an issue if the repository does not let workflows open one. In Foundations, `astro-latest.yml` updates Astro and its official packages with `@astrojs/upgrade` and opens a pull request with the results. Why: moves "a new Astro release arrives as a tested pull request". Verify: run both by hand on a test repository; each opens one pull request showing check results, a second run updates it instead of opening another, and a changed shared workflow reaches a test site without editing that site's workflow files.
   Blocked: checked 2027-01-02. Both ran on throwaway copies, and a second run updates the same pull request in a test. The Astro update has never run on GitHub; its first scheduled run is Monday 2027-01-04. Workflows may not open pull requests here, so it would open an issue. The upgrade half needs a test site in its own repository and a second release, and there is no release or tag yet.
16. Set up staging and production from one repository. `main` publishes to the staging address on every merge, and a `production` branch publishes to the real address. Staging shows a small "Test site" label, asks search engines to stay away, and never uses production keys. Why: moves "nothing reaches the real site until someone releases it". Verify: a merge to `main` changes staging and leaves production as it was; staging has the label and the no-index setting, and production has neither.
   Blocked: checked 2027-01-02. The production branch exists. The [last merge](https://github.com/shnfoundation/foundations/pull/33) reached staging (`009ec80`) and left production at the [release of 2027-01-01](https://github.com/shnfoundation/foundations/commit/d457c2b322f4ca1390b4535e3f877d3052e03b38). Staging has the label and the no-index tag, and production has no label. Pages on [the real address](https://foundations.shninc.dev/about/) carry a `noindex, nofollow` tag on purpose until Shawn launches the site (said on 2027-01-02), so this is not a fault. Still open: take the search tag off at launch and check the live pages then.
17. Add one Release action, started by a person. It lists what will ship, checks that staging runs that exact version and that its checks passed, then merges `main` into `production` with a merge commit and confirms the new version is live. Undoing a release republishes the previous one. Why: moves "nothing reaches the real site until someone releases it"; a merge commit keeps the two branches in step. Verify: a release puts the staging version live, a failed check or a newer commit on `main` stops it with a plain message, "nothing to release" is reported when there is nothing, and an undo brings the old version back.
   Blocked: checked 2027-01-02. A real release worked on 2027-01-01 (UTC): [show what would go live](https://github.com/shnfoundation/foundations/actions/runs/53083022122), then [release](https://github.com/shnfoundation/foundations/actions/runs/53083081970), which ended "It is live". The stops, "nothing to release" and undo pass in tests against a stand-in repository (`tests/releases/`). Missing: no real undo has been run.

### Lane: agents (owns: scripts/status.ts, .claude/skills/**, docs/guides/**, cms-publish.json, .github/workflows/content-check.yml, tests/agents/**; after: foundation, ui)

18. [x] Add the one-click Netlify button and four agent skills: `site-setup`, `customize-design` and `upgrade-site`, adapted from the old template, and `release-site`, adapted from Serve513's release skill, which shows what will ship and asks before it releases. `site-setup` creates the `production` branch and explains staging in plain words; someone who wants a single live site can skip it, plus `scripts/status.ts`, which says what is on and what is missing without printing a key. Write the same steps as plain guides in `docs/guides/`. On first setup, `site-setup` removes what belongs only to Foundations: `docs/case-study/`, `docs/devrelay/`, and the build notes template and check. Why: moves "a non-developer reaches a live site without a terminal". Verify: a fresh agent session given only "help me set up my site" gets a sample site branded and building, asks for no secret in chat, and `status.ts` output contains none of the fake keys it was given.
19. Make the site publishable by an agent. Ship `cms-publish.json`, the file `shawn-sandy/cm-agent` reads, describing every content type, and a content check that runs on `content/*` branches: it validates each entry, requires image alt text, and refuses the change if anything outside `src/content/` and `public/images/` was touched. An agent proposes a pull request with a preview, and a person merges it. Why: moves "an agent can add a post and change the home page's words". Verify: cm-agent's own spec validator passes `cms-publish.json` and a test fails when it no longer matches the content types; an agent session using cm-agent adds a post and edits the home page's opening line as one pull request; a missing title, a missing alt text and an edit to a layout file are each refused with a plain message.
   Blocked: checked 2027-01-02. The validator and the local agent run passed, but the check on GitHub has never run. Every Content check run has failed at startup ([example](https://github.com/shnfoundation/foundations/actions/runs/53303205784)): GitHub blocks `pull_request_target` on public repositories unless an Actions policy allows it. This needs that policy or a change to the workflow, and then a real `content/*` pull request, none of which has been opened.
20. [x] Add the `build-pages` and `manage-site` agent skills. With `build-pages`, a person says what they want ("a home page with our story, opening hours and a donate button") and the agent makes the page from the section library, shows a preview and changes it as they talk. With `manage-site`, they ask for everyday changes: menu, contact details, switches, new posts and updates. Both work in plain words, use only documented sections and settings, and say so when something needs new code. Why: moves "builds a site from the blank start by talking". Verify: a fresh agent session, starting from the blank version and given five plain sentences from a made-up food pantry, produces a home, about and contact page that pass every check, with no file changed outside `src/content/`, `src/site/`, `public/` and `site.config.ts`; asking for something no section covers gets an honest answer, not custom code.

### Lane: lead (after: foundation, ui, releases, agents)

21. [x] Write the README, `AGENTS.md`, the changelog and `docs/architecture.md`, including how to add an adapter, with Convex as the worked example, and how to add a React component to a page. Add the MIT license. Why: moves "a new adapter needs only its own folder". Verify: an agent that has only these documents adds a small fake database adapter that passes the shared suite without changing anything outside its folder and the provider list.
22. Make one trial site from the template with everything off, deploy it, and take it through an upgrade to a second test release. Run the step 1 script on it and save the results and matching screenshots in `docs/case-study/after.md`. Collect the build notes from every merged pull request into `docs/case-study/log.md`, oldest first, with the total time. Why: moves "moves a site to the next release" and the objective as a whole. Verify: it is live on a preview address, the walk in Verification passes on it, every measure in `before.md` has its match in `after.md`, and `log.md` has an entry for every merged pull request.
   Blocked: checked 2027-01-02. The trial upgrade on this computer and after.md stand. The trial site has not been deployed in its own repository. log.md is behind: it has 3 entries (pull requests 3, 4 and 5) and 27 pull requests have merged.
23. Search the repository for leftovers, run the full checks, and close `shawn-sandy/astro-basics` issue 394 with a link to Foundations. Why: moves "nothing from Turso or Starlight remains". Verify: searching for `turso`, `libsql`, `starlight` and `astro-basics` finds nothing outside the changelog and this record, and CI is green.
   Blocked: checked 2027-01-02. The search finds the old names only in the changelog and the two plans, and CI is [green on main](https://github.com/shnfoundation/foundations/actions/runs/53307915855). [astro-basics issue 394](https://github.com/shawn-sandy/astro-basics/issues/394) is still open.

## Acceptance Criteria

- [x] With every switch off, a new site builds with no `.env` file to static files only, and runs from any static host.
- [x] A new site gets its own name, menu, colours and font when someone changes only `site.config.ts` and `src/site/brand.css`.
- [x] A person builds a site from the blank start by talking: an agent turns plain requests into finished pages with no custom code, and every page passes the site's own checks.
- [ ] Nothing reaches the real site until someone releases it: merged work shows on staging first, and one action releases it or undoes the last release.
  Blocked: checked 2027-01-02. Merged work shows on staging first, and one action released it for real ([release run](https://github.com/shnfoundation/foundations/actions/runs/53083081970)). Missing: undoing the last release has only been done in tests.
- [ ] An agent can add a post and change the home page's words through a pull request that touches only content, and a broken entry or a code change on that branch is refused.
  Blocked: checked 2027-01-02. Done on a local branch, with bad changes refused. No `content/*` pull request has been opened, and the check on GitHub fails at startup on every pull request ([example](https://github.com/shnfoundation/foundations/actions/runs/53303205784)), so today it refuses nothing there.
- [x] With every switch off, each starter page sends at most 12 KB of CSS and 10 KB of JavaScript, compressed (the old home page sends 30 KB of CSS and the old About page 64 KB of JavaScript).
- [x] Each starter page scores at least 95 for performance on Lighthouse's phone setting (middle of three runs) and shows no accessibility violations in axe, in both themes.
- [x] Every starter page works by keyboard and at 320 pixels wide.
- [x] Starter pages look like the current design, compared side by side with the old template in both themes.
- [x] `npm run upgrade` moves a site to the next release and leaves every site file byte for byte the same.
- [ ] A new Astro release arrives as a tested pull request in Foundations, with no patches or experimental flags needed.
  Blocked: checked 2027-01-02. The update runs and reports on this computer. The [workflow](https://github.com/shnfoundation/foundations/actions/workflows/astro-latest.yml) has never run on GitHub, and workflows may not open pull requests in this repository, so it would open an issue.
- [x] An agent session following only the setup skill takes a fresh copy to a branded, working static site without asking the person to use a terminal.
- [x] A feature kept in a separate package, public or private, can be added to a site and removed again with no change to core files.
- [x] A new adapter needs only its own folder and one line in the provider list, and must pass the shared suite.
- [x] Before and after numbers, taken with the same script, sit side by side in `docs/case-study/`, with matching screenshots.
- [ ] Every merged pull request has build notes covering time, challenges, decisions and changes from the plan, and they are collected in `docs/case-study/log.md`.
  Blocked: checked 2027-01-02. All 27 merged pull requests have the four build notes filled in. Missing: log.md holds only 3 of the 27, and several say their time was not measured or not recorded (for example 10, 15, 16 and 33).
- [ ] `npm run check` exits 0 with no type errors and no failing tests, and every check in CI blocks a merge.
  Blocked: checked 2027-01-02. `npm run check` exits 0 here with no type errors and 235 of 235 tests passing. `main` requires three checks: types, lint, tests and build; pages in a real browser; sites with other settings. Missing: CI also runs "Sign-in, roles and database releases", and it is not required. Nor are the build notes, changelog, database changes and content checks. Administrators can also merge past the rule.
- [x] Nothing from Turso or Starlight remains in the code, settings or guides.
- [ ] After release: the one-click button on the README creates a live site from the released version.
  Blocked: checked 2027-01-02. The button is in the README, but there is no release or tag yet.

## Verification

1. Make a new site from the template. Change the name, menu and colours, add a post, deploy it, and read it on a phone-sized screen in light and dark.
2. Start again from the blank version. By talking only, have an agent set the name and colours and build a home, about and contact page for a made-up organization.
3. Ask an agent with cm-agent installed to write a post and change the home page's opening line. Check the preview, merge it, and see both on staging while the real site stays the same. Release, and see both live. Undo the release, and see the old version return.
4. Run `npm run upgrade` to the second test release. Compare the site files before and after, then repeat the first check.

## Follow-ups

- A donation layer, with its own brief. Free or paid is undecided. Until then, a donate button can link to the organization's existing donation page.
- A shop, last, as a separate paid or private add-on. It is not combined with donations.
- How a paid add-on is sold, licensed and installed, decided with the first one.
- Write the case study for Shawn's portfolio from `docs/case-study/`, the decisions here and the pull requests.
- Update SHNINC.AI's approved website brief to build on Foundations instead of the old template.
- A lighter docs feature to replace Starlight, with its own brief.
- The `ai` adapter, with its own brief once the first use is chosen, such as a site assistant, help drafting replies to contact messages, or daily summaries for staff.
- A direct connection for desktop agents such as Claude, so staff can manage a site without GitHub.
- A browser-based editor so staff can change text without an agent or GitHub.
- Moving existing sites (serve513, OnCue, Gleaner) onto Foundations.
- Turning adapters into published Astro plugins once several sites use them.
