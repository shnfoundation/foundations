# Set up Supabase

Supabase is the database. It remembers each person's role. You need it together with [Clerk](clerk.md), which signs people in. Set up Clerk's test side first: step 4 below needs it.

You make two projects: one for testing, one for the real site. Never share one between them. A project may add a monthly cost, so look at the prices first. The free plan has no automatic backups, and pauses a project that nobody has used for a while.

## 1. Make an account

Sign up at [supabase.com](https://supabase.com).

## 2. Make the test project

1. Click **New project**.
2. Name it for what it is, such as `my-site-test`.
3. Make a database password, and save it in your password manager. You need it later. On a Mac, this makes one and copies it without showing it:

   ```bash
   openssl rand -hex 24 | pbcopy
   ```

4. Keep the region Supabase recommends, or pick the one nearest your visitors.
5. Leave the Data API on. The site cannot work without it. Turn on row-level security for new tables: each new table then stays locked until a rule opens it.
6. Click **Create new project** and wait a minute or two.

## 3. Set up the database

Do this once on each new project.

1. Open **SQL Editor**.
2. Paste everything in `supabase/setup.sql` and click **Run**.

Or your agent can run it with the Supabase command line, after you have run `supabase login`. `<ref>` is the code after `/project/` in the project's web address:

```bash
supabase db query --linked --project-ref <ref> -f supabase/setup.sql --yes
```

`--yes` answers the command's question for you, which an agent cannot do itself. Check the project before you let it run.

To check, open **Table Editor**. There is a `profiles` table, marked as having row-level security.

Running it a second time stops with an "already exists" error and changes nothing.

## 4. Let Clerk's sign-ins in

1. In Clerk, open [the Supabase setup page](https://dashboard.clerk.com/setup/supabase), choose **Activate Supabase integration**, and copy the domain it shows.
2. In Supabase, open **Authentication**, **Sign In / Providers**, **Third-Party Auth**, add **Clerk**, and paste the domain.

## 5. Put the keys in

| Key                        | Where it is in Supabase                                              |
| -------------------------- | -------------------------------------------------------------------- |
| `SUPABASE_URL`             | **Project Settings**, **Data API**. Stop at `.co`: no `/rest/v1`     |
| `SUPABASE_PUBLISHABLE_KEY` | **Project Settings**, **API Keys**. It starts with `sb_publishable_` |

**Never use the secret key**, the one that starts `sb_secret_`. It can do anything. The site refuses it.

The test project's two values go in two places:

- **On your computer,** in the file named `.env`. If you have no `.env` yet, copy `.env.example`; if you have one, add to it. It is hidden: in Finder, press **Command + Shift + period**.
- **In Netlify,** under **Project configuration**, **Environment variables**, for **Deploy Previews** and **Branch deploys**.

Then turn on the switch: `database: 'supabase'`, with `auth: 'clerk'`. See [Turn on extras](turn-on-features.md). **A site that shares the template's code** never changes `site.config.ts`: set `auth=clerk,database=supabase` in the `SITE_SWITCHES` variable instead, as [Turn on for one site only](turn-on-features.md#turn-on-for-one-site-only) says.

## 6. Check it

1. `npm run` commands need the site [on your computer](set-up.md#working-on-your-own-computer), or your agent can run them. Run `npm run status`. It reads `.env` only, not Netlify.
2. Run `npm run dev`, open `/sign-up/` and make an account. You land on **Your account** with the role **Member**.
3. On that page, open **Setting up this site?** and copy the line.
4. In Supabase, check the project name at the top, open **SQL Editor**, paste the line and click **Run**. "Success. No rows returned" is normal.
5. Reload the page. The role now says **Super admin**.
6. Put the switch live: ask your agent to merge the `site.config.ts` change into `main`. That updates the test site. Add its test keys in Netlify first, or the build stops. Then sign up there and see the same.

## 7. The real site

1. Make a second project, such as `my-site-real`, and do steps 3 and 4 on it. In step 4, use the domain from Clerk's **Production** side.
2. In Netlify, add its two values for **Production** only. Keep `.env` on the test project.
3. Before the first release, give GitHub the two project IDs, both database passwords and an access token: [Database changes](turn-on-features.md#database-changes). Without them the release stops with "Nothing was changed". With `SITE_SWITCHES` instead, skip this: GitHub changes no database for you, so you do, as [Turn on for one site only](turn-on-features.md#turn-on-for-one-site-only) says.
4. Publish a new deploy. Then release, as [Test and release](test-and-release.md) says. With one site and no `production` branch, merging is already live, so add these values before you merge.
5. Sign up on the real site and do step 6 again. The test database and the real one share no people, so you make the first super admin in each.

## Delete a project you no longer need

Deleting cannot be undone. Supabase removes the data, the people in it and the backups.

1. Check that nothing still uses it: no Netlify variable, no `.env`, no GitHub setting and no other app holds its address or ID.
2. If you may want anything back, save a copy first, and check the file holds what you expect. `supabase db dump` saves only the structure unless you ask for the data too, with `--data-only`. It leaves out Supabase's own tables and uploaded files. Keep the copy private, since it can hold people's details.
3. In the project, open **Project Settings**, **General**, **Delete project**. Check the project's name, type it and confirm.

Not sure yet? A free project can be paused instead.

## Common traps

| What happens                                 | Why, and what to do                                                                                  |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| The keys are in, and nothing changed         | A feature also needs its switch in the settings.                                                     |
| The build says `SUPABASE_URL` is missing     | Netlify has no value for that kind of deploy. Production and test deploys each need their own.       |
| Netlify still behaves as before              | A new value is used from the next deploy on. Publish one.                                            |
| Sign-in works, but the account page does not | The Clerk domain in step 4 is missing or is the other side's, or step 3 was not run on this project. |

If a database password or token leaks, change it in Supabase at once.
