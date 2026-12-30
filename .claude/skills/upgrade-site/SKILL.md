---
name: upgrade-site
description: Moves a site to the newest version of Foundations without touching its own pages, colours or settings, and settles any clash. Use for "update my site", "is there a new version", "upgrade Foundations", "get the newest Astro", or when an upgrade pull request or issue needs help.
license: MIT
---

# Upgrade

The steps are in `docs/guides/upgrade.md`. The command does the work. You explain it, settle clashes and check the result.

## Steps

1. **Look for one that is waiting.** `gh pr list --head foundations-upgrade`. If there is one and it passed, tell them what is in it and that they can merge it. You do not need to do it again.

2. **Unsaved work?** `git status --porcelain` must print nothing. If it does not, ask whether to save it first. Never throw it away.

3. **Run it:** `npm run upgrade`. It makes its own branch.

4. **Then:**
   - **Already the newest:** say so. Done.
   - **Every check passed:** say what is new, look at the site with `npm run dev`, and ask before you merge.
   - **The checks failed:** read the end of the output and find the cause. If their own page or code uses something that changed, fix that, in their files. If the fault is in Foundations, go back to `main` and offer to report it at github.com/shnfoundation/foundations/issues. Leave out anything private.
   - **A clash:** for each file listed, look at what they had changed and why. Keep what they need and take the rest of the new version. If you cannot tell why they changed it, ask. Then run `npm install` and `npm run check`, and save. Suggest moving their change to `src/site/`, so it does not clash again.

5. **New database changes listed?** Say that the release applies them. If `.github/workflows/migrations.yml` is missing and the site has a database, use step 7 of the `turn-on-features` skill.

6. **Confirm that their files are the same:**

   ```bash
   git diff --stat main -- site.config.ts src/site src/pages src/content src/content.config.ts public cms-publish.json
   ```

   It must print nothing, unless you fixed something there and told them.

It still has to be released to reach the real site. See the `release-site` skill.
