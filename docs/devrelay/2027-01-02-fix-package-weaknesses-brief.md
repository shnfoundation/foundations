---
status: approved
created: 2027-01-02
updated: 2027-01-02
repo: shnfoundation/foundations
priority: High
difficulty: Medium
artifact: 6a28e733-dca3-4092-af0f-b6b04e71edc4
published: 6f924fcf0966
issue: https://github.com/shnfoundation/foundations/issues/32
---

# Implementation brief: Fix the weak packages Snyk found

**View:** [published page](https://claude.ai/artifact/E7KtJBJ3ttJuVs3MYgRqGF)

**Issue:** [#32](https://github.com/shnfoundation/foundations/issues/32)

**Goal:** Foundations, and every site built on it, installs with no known package weaknesses. Today `npm audit` lists 18 packages, 3 of them high. That is the likely reason Snyk is red on [ShawnSandy.dev](https://github.com/shawn-sandy/shawnsandy-dev/pull/121), which uses the same packages.

**Snyk:** [your projects](https://app.snyk.io/org/shawn-sandy/projects), [the report on ShawnSandy.dev](https://app.snyk.io/org/shawn-sandy/pr-checks/14b978fc-cf69-4844-8af0-2b58fb17bc6d), and [how to add a GitHub repository](https://docs.snyk.io/developer-tools/scm-integrations/organization-level-integrations/github). The first two need your Snyk sign-in.

**Scope:**

- Use fixed versions of seven packages that Astro and the Netlify adapter bring in. The newest Astro and Netlify packages still ask for the weak ones, so `package.json` names the fixed ones under `overrides`, exactly as tested:

```json
{
  "svgo": { "css-select": "^7.0.0", "css-what": "^8.1.0", "domutils": "^4.2.0" },
  "@vercel/nft": { "glob": "^15.0.21" },
  "archiver": { "readdir-glob": "^4.0.1" },
  "minimatch": "^11.0.33",
  "tar": "^8.2.5"
}
```

- Make `npm run upgrade` carry `overrides` to a site, with its own rules (see Constraints). Today it skips them.
- A test that runs the forced packages: shrink an SVG, zip a function, and pack and unpack an archive. No test does that today.
- Update `docs/guides/upgrade.md`, and say in `docs/architecture.md` why each override is there and when to remove it.
- Add Snyk to Foundations itself, so it checks every pull request here. It is not connected today.

**Constraints:**

- Do not use `npm audit fix --force`. It goes back to older major versions, such as Astro 5.
- Astro, the Netlify adapter and React stay at their current versions.
- Upgrade, when a site does not have an override: add it, and say so. The rule for packages would read this as "you removed it" and skip the fix for good.
- Upgrade, when a site changed an override: keep the site's, and say so, even if it is older.
- Upgrade, when a site uses that package directly: leave the override out, and say so. Otherwise npm refuses to install.
- An override can be a group, as above. Today's merge code crashes on one.
- A site upgrades with the command it already has, so this must be in 0.1.0, the first tag. ShawnSandy.dev has the older command and gets these files by hand.
- Snyk never holds a key in this repository: it connects through the developer's Snyk account. A Snyk check that is missing counts as not done, not as passed.
- Not included: adding Snyk to the developer's other sites, which the developer reviews first, other package updates, or the header work in [#31](https://github.com/shnfoundation/foundations/issues/31).

**Tried already:** In a throwaway copy with these overrides, `npm audit` found 0 weaknesses. `npm run check`, all 24 browser tests and all 47 tests in `npm run test:builds` passed, and so did a quick try of the SVG, zip and archive work. Snyk has not been run, and the upgrade change is not built.

**Developer handoff:**

Before starting:

- [ ] Add `shnfoundation/foundations` to your Snyk projects, with pull request checks on.

**Acceptance criteria:**

- [ ] After a clean `npm ci`, `npm audit` reports 0 weaknesses.
- [ ] `npm run check`, with the new SVG, zip and archive test in it, `npm run test:ui` and `npm run test:builds` exit 0.
- [ ] Snyk reports on the pull request that builds this, and passes.
- [ ] An upgrade adds an override the site never had, also when the site's starting release had it, and removes an unchanged one that Foundations dropped (unit test).
- [ ] An upgrade keeps an override the site changed, newer or older, grouped or not, and names it in its report (unit test).
- [ ] A site that uses `tar` directly at another version still installs after an upgrade, and the report says the override was left out (test).
- [ ] After release: Snyk passes on ShawnSandy.dev pull request 121 once it has these files.

**Verification:** From a fresh clone, install, build and open Home, the blog and a post. Then make a test site that has the new upgrade command and the old packages, upgrade it to a release with the overrides, and run `npm audit` in it: it reports 0.

**Delivery:** One pull request with the tests, the guides and a `CHANGELOG.md` line, merged once every check is green. Then the same files go into pull request 121. Foundations is tagged 0.1.0 only after Snyk passes there.

**Approval:** Approved by the developer on 2027-01-02. The developer then asked for the Snyk links and for Snyk on Foundations itself. Building waits until the developer says to start.
