---
status: approved
created: 2027-01-02
updated: 2027-01-02
repo: shnfoundation/foundations
priority: High
difficulty: Medium
artifact: 53cc1876-bc53-4660-a181-8136409ad645
issue: https://github.com/shnfoundation/foundations/issues/31
---

# Implementation brief: A logo, an open menu and a short bio

**View:** [published page](https://claude.ai/artifact/BMAU2FhKTCi8mceDLEDsd6)

**Issue:** [#31](https://github.com/shnfoundation/foundations/issues/31)

**Goal:** A site built with Foundations can show its own logo, keep its menu open on wide screens, and say who writes it, all from `site.config.ts`. Today the header shows only the name and hides the menu behind a button at every width, and a site that edits it clashes with the next upgrade. [ShawnSandy.dev](https://github.com/shawn-sandy/shawnsandy-dev/issues/119) needs this before it can move to Foundations.

**Scope:**

- A logo in place of the written name in the header, with an optional second file for the dark theme.
- A menu that is open in the header from 60rem (960 pixels) up, and behind the button below that.
- A name and a few words about the author, first in the side column on the blog, posts and topics.
- All three in `docs/guides/change-the-look.md`, and in the skills that change a site's look and menu.

**Constraints:**

- Each setting is optional and off. A site that sets none sees no change.
- The logo follows the theme button over the device's setting, in both directions.
- The site's name is still what a screen reader says for the logo.
- The menu is in the page once, so nobody hears or tabs through it twice.
- A menu too long for one line wraps to a second. It never pushes the page sideways, also beside the account menu when sign-in is on.
- The bio has its own label for screen readers: the column is called "Latest posts" today. A post that names another author does not show it.
- `tests/ui/` runs in every site, so it must pass with the settings on or off. Today `pages.spec.ts` and `shell.spec.ts` press the menu button at desktop width. CI needs a lasting run with all three on: `SITE_SWITCHES` cannot set them yet.
- Not included: a menu with levels, social links, a picture or a bio for each author, a new font, or the version tag.

**Acceptance criteria:**

- [ ] With no setting used, every page has the same HTML as on `main`, apart from generated file names, and looks the same at 390 and 1280 pixels in both themes (both built, compared by file and by screenshot).
- [ ] With the logo on, the right file shows for all four pairs of device and chosen theme, and the home link's name is the site's name (browser test).
- [ ] With the open menu on, every link shows with no button at 960 and 1280 pixels, ten items included, and the button works by keyboard at 390 and 768 (browser test).
- [ ] With the bio on, it shows under its own label on the blog, a post and a topic, and not on other pages or on a post by someone else (browser test).
- [ ] A missing logo file, in `src/content/images/` or `public/`, or an empty value, stops the build with a message that names the setting (unit test).
- [ ] `npm run check`, `npm run test:ui` and `npm run test:builds` exit 0, and CI also runs the browser tests with all three settings on, once alone and once with the extras on.

**Verification:** In a fresh copy, set a logo, the open menu and a bio in `site.config.ts` only. Look at Home, the blog and a post at 1280 and 390 pixels, switch the theme, and go through the header with the Tab key.

**Delivery:** One pull request with tests, the guide and a `CHANGELOG.md` line, merged once every check is green. It makes no version. ShawnSandy.dev starts once 0.1.0 is tagged, which waits for the developer to say "tag it".

**Approval:** Approved by the developer on 2027-01-02. Building has not started.
