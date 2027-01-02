---
pr: 23
title: GitHub's check passes when extras are on
url: https://github.com/shnfoundation/foundations/pull/23
merged: 2027-01-01
commit: 903cc661cb759385b90da2e7b75068e610066723
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# GitHub's check passes when extras are on

## In short

A site that turns on sign-in, the database, error reports or email can now release. Before, GitHub's automatic check stopped it, because the check has no real keys.

## Why we did it

Writing the setup guides showed that a switch in `site.config.ts` made the check fail with "is missing", and a release stops while the check fails. A small organization that turned on sign-in could not put later changes live.

## How it was built

1. **Give the check made-up keys.** They open nothing, and nothing built with them goes live. No real key is needed on GitHub, so none can reach a pull request. Netlify still stops a build whose real keys are missing.

From [`.github/workflows/shared-ci.yml`](https://github.com/shnfoundation/foundations/blob/903cc661cb759385b90da2e7b75068e610066723/.github/workflows/shared-ci.yml#L21-L28):

```yaml
      # Every switch a site leaves off stays off here, and there is no .env file. What it turned on needs
      # keys to build, so these made-up ones stand in. They open nothing, and nothing built here goes live.
      - run: npm run check
        env:
          PUBLIC_CLERK_PUBLISHABLE_KEY: pk_test_c3R1Yi5jbGVyay5hY2NvdW50cy5kZXYk
          CLERK_SECRET_KEY: stand-in-clerk-secret
          SUPABASE_URL: http://127.0.0.1:9
          SUPABASE_PUBLISHABLE_KEY: sb_publishable_stand-in
```

2. **Do the same for the weekly upgrade,** which runs the same check. A test compares both workflows with one list of stand-in values, so they cannot drift.
3. **Try a copy with every extra on.** This showed that the page checks failed too, for four reasons: they had no keys, pictures moved to Netlify's address, redirected scripts had no body to weigh, and Clerk's own script is large.
4. **Give Clerk's script its own allowance.** It is about 128 KB and goes to every page once sign-in is on. Notice that the extra room is added only when the sign-in page exists, so the limit with extras off is unchanged.

From [`tests/ui/pages.spec.ts`](https://github.com/shnfoundation/foundations/blob/903cc661cb759385b90da2e7b75068e610066723/tests/ui/pages.spec.ts#L115-L124):

```ts
  // Clerk sends its own script to every page once sign-in is on.
  const signIn = (await answers(page, '/sign-in/')) === 200 ? limits.jsOfSignIn : 0
  for (const path of await everyPage(page)) {
    const { css, js } = (weights[path] = await weigh(page, path))
    expect(css, `styles on ${path}`).toBeLessThanOrEqual(limits.css)
    // A page only has one of these when its owner put a React component on it.
    const component = (await page.locator('astro-island').count()) > 0
    expect(js, `scripts on ${path}`).toBeLessThanOrEqual(
      (component ? limits.jsWithComponent : limits.js) + signIn,
    )
```

5. **Run the page checks with every switch on** in Foundations' own automatic checks, so this cannot come back unseen.

## Decisions

- **Made-up keys in the workflow.** Turned down: a way to skip the key check. Why: a build that lacks real keys can then never go live.
- **A separate allowance for Clerk's script.** Turned down: leaving it out of the weighing. Why: any other heavy script is still caught.

## What went wrong

The known problem named one failing check, and there turned out to be more: the weekly upgrade and the page checks failed as well. A review also found that the changelog line was missing, and it was added.

## Try it yourself

Open [the shared check](https://github.com/shnfoundation/foundations/blob/903cc661cb759385b90da2e7b75068e610066723/.github/workflows/shared-ci.yml) and find the `env` list under `npm run check`. Every value there is plainly made up.

## For developers

- [Pull request 23](https://github.com/shnfoundation/foundations/pull/23), which refers to [issue 2](https://github.com/shnfoundation/foundations/issues/2)
- **Time:** the notes say "Under an hour, estimated", so no number of minutes is recorded.
- [`tests/foundation/stand-in-keys.ts`](https://github.com/shnfoundation/foundations/blob/903cc661cb759385b90da2e7b75068e610066723/tests/foundation/stand-in-keys.ts) holds the values, and `tests/extras/every-switch.builds.test.ts` compares them with the workflows. The other fixes are in `tests/ui/`.
- Checked before merging: `npm run check`, and the page checks with extras on and off. `npm run test:builds` passed except two files that need Playwright's own browser, which were left to GitHub.
- **Reaching sites:** they call the shared workflows at `@production`, so the check is fixed for them at the next release of Foundations. The page checks live in each site's own copy, so those also need an upgrade.
- The known-problem notes were removed from the four service guides.

## Video idea

- **Worth a video:** yes
- **The one idea:** a check can use pretend keys, and a live build never should
- **Opening:** you switch on sign-in and suddenly cannot publish anything
- **Show:** the red check, the list of made-up keys and the script allowance
- **Facts it may use:** only from this entry
