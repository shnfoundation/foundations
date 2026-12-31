# Set up Clerk

Clerk signs people in. [Supabase](supabase.md) remembers their role, so you need both.

A Clerk app has two sides. **Development** is for testing and works on any address. **Production** is for the real site, and needs a web address you own: a `.netlify.app` address will not do. Each may have its own price, so look first.

## 1. Make an app

1. Sign up at [clerk.com](https://clerk.com).
2. Click **Create application**. Give each website its own app, so one can never affect another.
3. Name it and pick how people sign in. Email is the simplest to start with.
4. Stay on **Development** for now.

## 2. Put the test keys in

In Clerk, open **API keys** and choose **Astro**.

| Key                            | What it is                             |
| ------------------------------ | -------------------------------------- |
| `PUBLIC_CLERK_PUBLISHABLE_KEY` | Starts with `pk_test_`. Not a secret   |
| `CLERK_SECRET_KEY`             | Starts with `sk_test_`. Keep it secret |

They go in two places:

- **On your computer,** in the file named `.env`. If you have no `.env` yet, copy `.env.example`; if you have one, add to it. Delete any older lines with the same names.
- **In Netlify,** under **Project configuration**, **Environment variables**, for **Deploy Previews** and **Branch deploys**. Tick **Contains secret values** for the secret key only.

Now do steps 1 to 6 of [the Supabase guide](supabase.md), then come back. It connects the two, and has you turn on the switch: `auth: 'clerk'` and `database: 'supabase'`. Add `admin: true` for a page where staff change roles.

## 3. Check it

`npm run` commands need the site [on your computer](set-up.md#working-on-your-own-computer), or your agent can run them. Run `npm run status`, then `npm run dev`. Open `/sign-up/`, make an account and land on **Your account**. Then make yourself super admin, as step 6 of the Supabase guide says. Put the switch live: ask your agent to merge the `site.config.ts` change into `main`. That updates the test site. Add its test keys in Netlify first, or the build stops. Then try the same on your test site.

## 4. The real site

1. In the app, click **Go to prod** (or **Create production instance**) and choose to copy the development settings.
2. Enter your site's domain.
   - If the site is at a subdomain, such as `app.example.org`, choose **secondary application**. Primary puts every DNS record on `example.org` itself.
   - If the site is at `example.org` itself, choose primary.
3. Copy both live keys, `pk_live_` and `sk_live_`. The secret key is shown only once, so save it in your password manager.
4. In Clerk, with **Production** selected, open **Domains** to see the DNS records.
5. Add them where your domain's nameservers point. That is not always where you bought the domain. If it is Netlify: leave the project, open **Domains**, choose the domain, then **Add new record**.
   - For a site at `app.example.org`, Clerk may show a name without the `.app` part, such as `clerk`. Enter `clerk.app`.
   - Netlify cannot edit a record. Delete it and add it again.
6. Back in Clerk, wait until every record says verified. If Clerk then shows **Deploy certificates** on its home page, click it.
7. Make the real database: steps 1 to 3 of [the Supabase guide](supabase.md#7-the-real-site). Then turn on the Supabase integration again, with **Production** selected, at [the Supabase setup page](https://dashboard.clerk.com/setup/supabase). Give the new domain to your **real** Supabase project.
8. In Netlify, add the two live keys for **Production** only. Publish a new deploy. Then release, as [Test and release](test-and-release.md) says. With one site and no `production` branch, merging is already live, so add these values before you merge. **With the switch in `site.config.ts`, a release stops here today:** see [GitHub's check](clerk.md#githubs-check).

Google, GitHub and other sign-in buttons need your own credentials from those companies on the Production side. Email sign-in does not.

**Check:** sign up on the real site, open `/account/` and make the first super admin in the real database.

## Common traps

| What happens                                     | Why, and what to do                                                                    |
| ------------------------------------------------ | -------------------------------------------------------------------------------------- |
| "is a live key. Use a test key here."            | A live key is in `.env` or on a test deploy. Live keys go in Netlify, Production only. |
| "`CLERK_SECRET_KEY` is missing"                  | Netlify has no value for that kind of deploy.                                          |
| You changed the Clerk domain and sign-in stopped | The publishable key and the email records changed with it. Copy them again.            |
| The Google button fails on the real site         | Production needs your own Google credentials.                                          |
| Sign-in works, but the account page does not     | Supabase does not have this side's Clerk domain. Do step 7.                            |

If a secret key leaks, make a new one in Clerk under **API keys**, delete the old one, and update Netlify.

## GitHub's check

**A known problem.** After `auth`, `database`, `logging` or `email` is turned on in `site.config.ts`, GitHub's check **Types, lint, tests and build** fails with "is missing", because the check has no keys. A release stops while it fails. Netlify builds are not affected. It is not fixed yet.

**The way round it:** leave `site.config.ts` as it is and turn the feature on with the `SITE_SWITCHES` variable in Netlify, as [Turn on for one site only](turn-on-features.md#turn-on-for-one-site-only) says. GitHub does not see it, so the check passes. You then apply database changes yourself.
