# Test and release

A change goes through three places:

1. **Your computer or a preview.** You try it.
2. **The test site.** Everything merged into `main` shows here. Ask someone else to look.
3. **The real site.** It changes only when a person releases it.

## Release

1. Look at the test site.
2. On GitHub, open **Actions**, **Release**, **Run workflow**.
3. Choose **Show what would go live** and run it. It lists the changes and does nothing else.
4. Run it again with **Release**.

It stops, and says why, when:

- the test site does not show the newest version yet
- the checks failed or are still running
- someone added something after you pressed the button

When it is done, it has seen the new version on the real site.

If the release changes the database, it checks that the test database has the change, applies it to the real one, and only then publishes the site. If that fails, the old site stays. [Turn on extras](turn-on-features.md#database-changes) says how to set it up.

## Go back

Run it with **Undo the last release**. The version before comes back in a few minutes. Your newer work is not lost: it stays on the test site, and the next release includes it. Fix the problem before you release again.

An undo changes the site, not the database.

## One site, no test site

If you did not make a `production` branch, every merge into `main` goes live at once and there is nothing to release. To add a test site later, follow step 3 of [Set up](set-up.md).
