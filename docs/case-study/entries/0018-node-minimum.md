---
pr: 18
title: Node is a minimum, not one exact version
url: https://github.com/shnfoundation/foundations/pull/18
merged: 2026-12-31
commit: 436e3f3923ecd51167bf9dd39ccb3eeca9f938aa
steps: none
agent_minutes: 20
person_minutes: 0
time_basis: estimated
---

# Node is a minimum, not one exact version

## In short

Anyone with Node 22.23.4 or newer can now work on the site with the Node they already have. Before, opening the folder could prompt them to install that one exact version.

## Why we did it

A small file, `.nvmrc`, named version 22.23.4. Tools that switch Node versions, such as fnm, read it and asked to install exactly that, even when a newer Node was there. The docs already said "22.23.4 or newer".

## How it was built

1. **Remove the version file.** fnm then reads the minimum from `package.json`, which says `>=22.23.4`. An older Node is still refused. One side effect: nvm no longer picks a version by itself in this folder.
2. **Name the version in each workflow.** The automatic jobs on GitHub used to read the file. They now say Node 22 themselves. Reading `package.json` instead would have taken the newest Node there is.
3. **Keep the old file on the list of Foundations files.** That is what lets an upgrade remove a site's unchanged copy.
4. **Add a test that holds all this in place.** Notice that it counts the workflow steps that set up Node and expects the same number of `node-version: 22` lines.

From [`.github/node-version.test.ts`](https://github.com/shnfoundation/foundations/blob/436e3f3923ecd51167bf9dd39ccb3eeca9f938aa/.github/node-version.test.ts#L12-L19):

```ts
it('runs every workflow on Node 22, without reading a version file a site may not have', () => {
  for (const name of readdirSync(new URL('workflows/', import.meta.url))) {
    const text = read(`.github/workflows/${name}`)
    const setups = text.match(/uses: actions\/setup-node@/g)?.length ?? 0
    expect(text.match(/node-version: 22$/gm)?.length ?? 0, name).toBe(setups)
    expect(text, name).not.toContain('node-version-file')
  }
})
```

A new workflow that forgets to name the version now fails this test.

## Decisions

- **No version file at all.** Turned down: keeping one with a pinned version. Why: any pinned version brings the prompt back.
- **The automatic jobs stay on Node 22.** Why: it is the line Netlify builds with. Node 22 leaves support in April 2027.

## What went wrong

The first check run failed because the working copy had borrowed packages from an older one. Installing its own fixed it. A review also found that the line in the changelog was missing, and it was added.

## Try it yourself

In a copy of this repository, after `npm ci`, run:

```bash
npx vitest run .github/node-version.test.ts
```

Four tests should pass.

## For developers

- [Pull request 18](https://github.com/shnfoundation/foundations/pull/18)
- **Time:** about 20 minutes of agent work and no hands-on time, both estimated.
- [`.github/node-version.test.ts`](https://github.com/shnfoundation/foundations/blob/436e3f3923ecd51167bf9dd39ccb3eeca9f938aa/.github/node-version.test.ts) holds the tests. The workflows are in `.github/workflows/`, and `netlify.toml` already pinned its own version.
- Checked before merging: `npm run check`, `npm run test:builds`, and fnm 1.39 with a folder holding only one Node version at a time.
- **Noted when it merged:** sites call the shared workflows at `@production`, which still read `.nvmrc`. A copy made from `main` before the next release would fail its checks, so the pull request asked for a release soon.
- The pull request also ticked one developer task in the part 2 blueprint, on the developer's report.

## Video idea

- **Worth a video:** not on its own. It could join a video about making setup easy.
- **The one idea:** ask for the oldest version you need, not one exact version
- **Opening:** you open a project and your computer asks you to install something you already have, only older
- **Show:** the one-line file, the prompt going away, and the test that keeps it away
- **Facts it may use:** only from this entry
