---
name: release-site
description: Puts what is on the test site onto the real site, or undoes the last release, after showing exactly what will change and getting a clear yes. Use for "release the site", "publish it", "make it live", "what would go live", "undo that" or "go back to the old version".
license: MIT
---

# Release

`docs/guides/test-and-release.md` explains it for people. The Release action on GitHub does the work and the checking. You show what will happen, ask, start it and report.

**Never start a release or an undo without a clear yes in this conversation, after they have seen the list.** A yes to an earlier release does not count, and neither does a passing check.

## Steps

1. **Is there a test site?** `git ls-remote --heads origin production`. If it prints nothing, every merge already goes live. Say so and stop, or offer the test site from the `site-setup` skill.

2. **See what would go live.**

   ```bash
   gh workflow run release.yml --ref main -f what="Show what would go live"
   ```

   Find the run with `gh run list --workflow release.yml --limit 1`, wait with `gh run watch <id>`, and read it with `gh run view <id> --log`. Without `gh`, ask them to open **Actions**, **Release**, **Run workflow** on GitHub.

3. **Stop if it stopped.** Give the reason in plain words. Do not look for a way around it: wait for the test site, or help fix the check.

4. **Database changes listed?** The release applies them before the site. Say so in your question: an undo brings the old site back, and leaves the database as it is. If it names a missing password, "Database changes" in `docs/guides/turn-on-features.md` says where a person adds it.

5. **Ask.** Give the test site's address and the list in plain words: "These three things will go live: ... Shall I release it?"

6. **On a yes,** run it again with `-f what="Release"` and wait. It finishes only when the real site shows the new version.

7. **Report** the address and what is live. If it was published but not seen, say that, and that Netlify's newest deploy will tell why.

## Undo

Say what it does: the version before comes back, newer work stays on the test site, and the database does not change. Ask. On a yes, use `-f what="Undo the last release"`. Then help find what was wrong before the next release, because that one will include the same work.

## Never

Do not push to `production`, merge into it, or change it in any other way. The action keeps it exactly equal to what was tested.
