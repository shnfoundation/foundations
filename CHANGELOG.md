# Changelog

What changed in each version, newest first. A version is a tag such as `v1.0.0`.

## 1.0.0, not released yet

The first version. It replaces the `astro-basics` template, and starts fresh.

- A static site with no database and no keys: home, about, contact, blog, topics, RSS feed, sitemap and a page for wrong addresses
- 14 page sections that need no code
- A picture in a `Hero` can move, with a still one for people who ask for less motion. The home page has a blueprint that draws itself.
- Foundations' own pages are about Foundations. Setting up a new copy swaps in a sample organization.
- One settings file, `site.config.ts`, and one file for colours and font, `src/site/brand.css`
- Light and dark themes
- Switches for sign-in, a database, error reports, email, phone install and staff screens. All are off, and the first providers come in the next version.
- A test site and a real site from one repository, with a Release action that can undo itself
- `npm run upgrade`, and a weekly pull request when there is a new version
- Agent skills to set up, design, build, manage, release and upgrade a site, and `cms-publish.json` for publishing agents
- Not carried over from the old template: Turso, libSQL and the Starlight docs
