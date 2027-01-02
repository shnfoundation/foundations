# Changelog

What changed, newest first. Every pull request adds a line under Unreleased. When a version is made, those lines move under its number. A version is a tag such as `v0.1.0`.

## Unreleased

Merged since part 1 (#5).

- The build story has entries for the two changes merged after it was caught up, and its log is rebuilt (#39)
- Fixed: the check on an agent's words never ran, because GitHub now blocks how it starts in public repositories. A policy allows it here. A public site made from Foundations needs the same policy once: see step 6 of the setup guide (#38)
- The check on an agent's words starts only when a page, a post or `words.json` changes. A `content/` branch with only code or only pictures is not checked. Do not make it a required check. To get this in a site you already have, copy `content-check.yml` from `scripts/site-files/workflows/` to `.github/workflows/` (#38)
- Agents are now told that the live site is hidden from search engines on purpose until launch, so they leave it that way, and to write a build story entry after every merge without being asked. Nothing in the code changed (#36)
- The build story has an entry for every merged pull request, and its log shows the times that were recorded (#35)
- The part 1 plan says what is proven and what is still missing for each open item. It and the website brief say the live site is hidden from search engines on purpose until launch. Nothing in the code changed (#34)
- The plan for fixing known weaknesses in the packages Foundations brings in is approved, and has its own issue. Nothing in it is built yet (#33)
- The version is 0.1.0, the first one to be released. The files said 1.1.0, but nothing had been released under that number (#30)
- The guides now have the setup steps that were missing: Google sign-in on the real site, the DNS records to expect, protecting a domain from fake email, keys in a worktree, and deleting an old database project (#29)
- The free version and handover plan is approved, and has its own issue. Nothing in it is built yet (#28)
- A Services page on Foundations' own website says what SHN Inc. offers for pay and how to ask, and setup removes it from new sites. A menu item or call to action can now show only while a page exists (#25)
- The free version plan has the developer's answers on the website, the help link, donations and who tests the checklist (#26)
- Fixed: GitHub's check failed, and a release stopped, once a site turned on sign-in, the database, error reports or email in `site.config.ts` (#23)
- The website says that sign-in, the contact form and the other extras are here and off until you turn them on, no longer that they are coming (#24)
- The free version plan matches what has merged since it was written, and lists the questions still open (#22)
- A privacy policy and terms of service, linked from the footer and the sign-in forms. A new copy of Foundations does not keep them: setup removes them (#21)
- Setup guides for Clerk, Supabase, Resend and Axiom, each from no account to working on the real site (#20)
- One deployed site can turn extras on from its hosting settings, with `SITE_SWITCHES`, and leave `site.config.ts` as it is (#19)
- Node 22.23.4 or newer is enough: `.nvmrc` is gone, so a version switcher no longer asks you to install that exact version (#18)
- The switches from part 1 now have something behind them. All are still off until you turn them on. (#10)
- Sign-in with Clerk, and roles in Supabase: member, admin and super admin (#10)
- An account page, and staff screens to see people and change roles (#10)
- A contact form that works without scripts, with email through Resend (#10)
- Error reports in Axiom, with a number that a visitor can quote. A page that fails now shows that number. (#10)
- Install on a phone, with pages that open without a connection (#10)
- Database changes are proven on their pull request, applied to the test database on merge, and to the real one before a release (#10)
- A site made before this that gets a database needs two files: copy `migrations.yml` and `release.yml` from `scripts/site-files/workflows/` to `.github/workflows/` (#10)
- The `turn-on-features` skill and its guide (#10)
- The short messages when a page fails, needs sign-in or is refused are now in `src/content/words.json`, so a site can translate them (#10)
- Fixed: a button in a form, such as `<Button type="submit">`, did nothing when pressed (#10)
- Every pull request now adds a line here, and a check asks for it (#17)
- Plans for the free version, a site's own workflow, safer updates and more hosts (#16)
- Foundations' own pages are about Foundations. Setting up a new copy swaps in a sample organization. (#15)
- The home page picture has no label or card around it (#15)
- The `Hero` picture is larger on wide screens (#14)
- The brand colour is now the blue of the home page blueprint, also in the icon (#13)
- Headings and labels show as they are typed, no longer in capitals (#12)
- A picture in a `Hero` can move, with a still one for people who ask for less motion. The home page has a blueprint that draws itself. (#11)
- The plan for foundations.shninc.dev, and how to write and say SHN Inc. (#9)
- Claude reviews pull requests, and answers when it is mentioned on GitHub (#8)
- The build story covers pull requests 3, 4 and 5 (#7)

## 0.1.0, not released yet

The first version. It replaces the `astro-basics` template, and starts fresh.

- A static site with no database and no keys: home, about, contact, blog, topics, RSS feed, sitemap and a page for wrong addresses
- 14 page sections that need no code
- One settings file, `site.config.ts`, and one file for colours and font, `src/site/brand.css`
- Light and dark themes
- Switches for sign-in, a database, error reports, email, phone install and staff screens. All are off.
- A test site and a real site from one repository, with a Release action that can undo itself
- `npm run upgrade`, and a weekly pull request when there is a new version
- Agent skills to set up, design, build, manage, release and upgrade a site, and `cms-publish.json` for publishing agents
- Not carried over from the old template: Turso, libSQL and the Starlight docs
