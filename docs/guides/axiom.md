# Set up Axiom

Axiom keeps error reports. When a page fails, the visitor sees a number. You search for it in Axiom to see what went wrong. Passwords, keys and email addresses are taken out first. Axiom has its own prices and limits, such as how many datasets you may have, so look first.

**Only pages that run on a server report anything.** Those come with sign-in or the contact form. With neither on, your pages are all made ahead of time and Axiom stays empty.

## 1. Make an account

Sign up at [app.axiom.co](https://app.axiom.co). Note whether your data is kept in the US or the EU.

## 2. Make a dataset and a token

Do this twice: once for testing, once for the real site, such as `my-site-test` and `my-site-real`.

1. Open **Datasets**, **New dataset**. Choose **Custom events** and name it. Turn **Ingest token** off.
2. On the new dataset, click **Create a new token**. In the advanced options, tick only **Ingest** for that dataset.
3. Copy the token at once and save it in your password manager.

| Key             | What it is                                                                |
| --------------- | ------------------------------------------------------------------------- |
| `AXIOM_TOKEN`   | The token. Keep it secret                                                 |
| `AXIOM_DATASET` | The dataset's full name, exactly                                          |
| `AXIOM_URL`     | Leave it empty for US data. For EU data, `.env.example` shows what to put |

## 3. Turn it on and test

1. Put the test values in the file named `.env` on your computer. If you have no `.env` yet, copy `.env.example`; if you have one, add to it.
2. In Netlify, under **Project configuration**, **Environment variables**, add them for **Deploy Previews** and **Branch deploys**. Tick **Contains secret values** for the token.
3. In `site.config.ts`, set `logging: 'axiom'`. See [Turn on extras](turn-on-features.md). **A site that shares the template's code** never changes `site.config.ts`: set `logging=axiom` in the `SITE_SWITCHES` variable instead, as [Turn on for one site only](turn-on-features.md#turn-on-for-one-site-only) says.
4. `npm run` commands need the site [on your computer](set-up.md#working-on-your-own-computer), or your agent can run them. Run `npm run status`, then `npm run dev`. Open a page that runs on the server: `/account/` with sign-in on, or `/contact/send` with the contact form on.
5. In Axiom, open **Query** (not the dataset's own page), pick the dataset and set the time range to the last hour. There is an entry with that page's path.
6. Put the switch live: ask your agent to merge the `site.config.ts` change into `main`. That updates the test site. Add its test keys in Netlify first, or the build stops. Then do the same on your test site.

## 4. The real site

In Netlify, add the real dataset's values for **Production** only. Publish a new deploy. Then release, as [Test and release](test-and-release.md) says. With one site and no `production` branch, merging is already live, so add these values before you merge. **With the switch in `site.config.ts`, a release stops here today:** see [GitHub's check](clerk.md#githubs-check). Open one of those pages on the real site and look for it in the real dataset.

## Common traps

| What happens                              | Why, and what to do                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Nothing arrives                           | You only opened ordinary pages. Open `/account/` or `/contact/send`.                                   |
| Still nothing                             | Wrong token, dataset name or region. Netlify's function logs say "The log service did not take these". |
| You find no entries                       | The time range is too short, or you picked another dataset.                                            |
| GitHub's check fails after you turn it on | A known problem: see [the note in the Clerk guide](clerk.md#githubs-check).                            |

If a token leaks, delete it in Axiom, make a new one and update Netlify.
