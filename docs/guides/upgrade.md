# Upgrade

New versions of Foundations bring fixes and the newest Astro. Your own files never change: your settings, colours, pages, posts and pictures stay exactly as they are.

## The easy way

Every Monday your site looks for a new version. When there is one, a pull request appears on GitHub with what changed and whether the checks passed. Look at its preview and merge it. Then [release](test-and-release.md) as usual.

If the pull request needs help, tell your agent "Update my site".

## By hand

Save your work first. Then:

```bash
npm run upgrade
```

It makes a new branch, so the one you were on is as it was. At the end it says one of these:

- **Every check passed.** Merge the branch.
- **The checks failed.** The message shows why. Go back to `main` and nothing has changed.
- **It needs a person.** You had changed a file that belongs to Foundations, and the new version changes the same lines. Both versions are in the file, between `<<<<<<<` and `>>>>>>>`. Keep the right one, remove those marks, then run `npm install` and `npm run check`, and save.

If it lists new database changes, there is nothing to do by hand once GitHub can reach your database: the release applies them, or the merge does if you have no test site. See [Database changes](turn-on-features.md#database-changes).

## What belongs to whom

| Yours, never changed                        | Foundations, updated                                       |
| ------------------------------------------- | ---------------------------------------------------------- |
| `site.config.ts`                            | `src/core/`, `src/adapters/`, `src/features/`              |
| `src/site/`, `src/pages/`, `src/content/`   | `scripts/`, `tests/`, `docs/guides/`                       |
| `src/content.config.ts`, `cms-publish.json` | `astro.config.ts`, `netlify.toml` and other settings files |
| `public/`                                   | the agent skills that came with it                         |

In `package.json`, only the packages and scripts from Foundations change. If you moved one ahead yourself, yours stays.

Put your own code in `src/site/` and `src/pages/`, and upgrades stay easy.
