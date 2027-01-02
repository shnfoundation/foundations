# Turn on extras

Everything here is off until you want it. Tell your agent "turn on sign-in", or follow these steps.

**A feature needs both its switch and its keys.** Keys alone turn nothing on, and a switch without keys stops the build.

**Which switch?** A site with its own copy of the code changes `site.config.ts`. A site that shares the template's code, such as the template's own live site, is switched on with the `SITE_SWITCHES` variable, **never** by editing the template's `site.config.ts`. The template stays all off, because every new copy starts from it. See [Turn on for one site only](#turn-on-for-one-site-only).

Every extra works the same way:

1. Change its line in `site.config.ts`.
2. Put its keys in a file named `.env` on your computer. Copy `.env.example` to start. A key never goes in chat, in `site.config.ts` or on GitHub.
3. Run `npm run status`. It says what is missing, and never shows a key.
4. Put the same keys in Netlify, under **Environment variables**. A build without them stops and names them.

The services below have their own prices. Look at them first.

## Turn on for one site only

To turn extras on for one deployed site and leave `site.config.ts` as it is, add the variable `SITE_SWITCHES` in Netlify, under **Environment variables**, with a value for **Production** only. For example:

```
auth=clerk,database=supabase,admin=true,logging=axiom,email=resend,contact.email=hello@example.org
```

- The names are `auth`, `database`, `logging`, `email`, `pwa`, `admin` and `contact.email`. What you do not name stays as `site.config.ts` has it.
- Each extra still needs its keys. A wrong name, a wrong value or a missing key stops the build and says which.
- `email` needs `contact.email`, here or in `site.config.ts`. It is shown on your contact page.
- Publish a new deploy after you change it.
- GitHub does not see this variable. With `database: false` in `site.config.ts`, a release does not apply database changes, so you do, in Supabase's SQL Editor, **before** you release. Choose **Show what would go live** first: it lists new ones.
  - A new database: run `supabase/setup.sql` once.
  - Later, for each new file in `supabase/migrations/`, such as `20270101120000_add_nickname.sql`: run the file, then run this line, with the number and the name from the file's name. Without it, a release that applies changes for you later would run the file again and fail.

    ```sql
    insert into supabase_migrations.schema_migrations (version, name) values ('20270101120000', 'add_nickname');
    ```

## Test keys and real keys

Your test site and your real site must not share keys or data. In Netlify, each variable can have one value for **Production** and another for **Branch deploys** and **Deploy Previews**. Put real keys only in Production. A test site that is given a live Clerk key refuses to build.

## Sign-in and roles

Step by step, from no account to the real site: [Set up Clerk](clerk.md), then [Set up Supabase](supabase.md).

People can sign in, and each has a role: member, admin or super admin. You need an account at [Clerk](https://clerk.com), which signs people in, and at [Supabase](https://supabase.com), which remembers their role.

1. Make a project in each.
2. In Clerk, open [the Supabase setup page](https://dashboard.clerk.com/setup/supabase), choose **Activate Supabase integration**, and copy the Clerk domain it shows.
3. In Supabase, open **Authentication**, **Sign In / Providers**, **Add provider**, choose **Clerk** and paste that domain.
4. In Supabase, open the **SQL Editor**, paste everything in `supabase/setup.sql` and run it once.
5. In `site.config.ts`, set `auth: 'clerk'` and `database: 'supabase'`. For a page where staff see people and change roles, add `admin: true`.
6. Add these keys:

   | Key                            | Where it is                                                       |
   | ------------------------------ | ----------------------------------------------------------------- |
   | `PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk, API keys                                                   |
   | `CLERK_SECRET_KEY`             | Clerk, API keys                                                   |
   | `SUPABASE_URL`                 | Supabase, Project Settings, Data API. Only the part up to `.co`   |
   | `SUPABASE_PUBLISHABLE_KEY`     | Supabase, Project Settings, API Keys. It starts `sb_publishable_` |

7. Start the site, sign up, and open `/account/`. Under **Setting up this site?** is one line. Run it in Supabase's SQL Editor. From then on you can change roles at `/admin/`.

For the real site, do this again with a second Supabase project and Clerk's production side.

## A contact form

Step by step: [Set up Resend](resend.md).

Messages arrive at `contact.email` in `site.config.ts`. You need an account at [Resend](https://resend.com) and a domain you verified there.

1. Set `email: 'resend'`.
2. Add `RESEND_API_KEY`, and `EMAIL_FROM`, an address on that domain.

Without it, your contact page keeps showing your address and phone.

## Error reports

Step by step: [Set up Axiom](axiom.md).

When a page fails, the visitor sees a number they can tell you. Search for it in [Axiom](https://axiom.co) to see what went wrong. Passwords, keys and email addresses are taken out first.

1. In Axiom, make a dataset, and a token that may only ingest into it.
2. Set `logging: 'axiom'`.
3. Add `AXIOM_TOKEN` and `AXIOM_DATASET`. If your Axiom data is in the EU, also add `AXIOM_URL`; `.env.example` shows it.

## Install on a phone

Set `pwa: true`. It needs no account. People can add your site to their home screen, and pages they opened since your last release still work without a connection. The icon is `public/favicon.svg`. Pages for signed-in people are never kept on the phone.

Just above the footer, your pages show short steps on Android and in Safari on an iPhone. Here they are in full. Names in the menus can differ a little between versions.

**On Android, in Chrome**

1. Open your site and tap the menu, the three dots by the address.
2. Tap **Install**, or **Add to Home screen**, and confirm. In some versions, **Install** is under **Install and create shortcut**.

Or use the **Install this site** button. It takes the place of the steps on the page once Chrome allows it: after you tap the page and spend about 30 seconds on it.

**On an iPhone, in Safari**

1. Open your site and tap **Share**. If you do not see it, tap the page menu button by the address first.
2. Scroll down and tap **Add to Home Screen**. If it is not there, tap **Edit Actions** at the end of the list and add it.
3. If you see **Open as Web App**, turn it on. Then tap **Add**.

**On an iPhone, in Chrome**

1. Open your site and tap **Share**, on the right of the address bar.
2. Tap **Add to Home Screen**, then **Add**.

Browsers on an iPhone do not offer an install button, so the Share menu is the only way.

## Database changes

Updates to Foundations, or your own features, may change the database. GitHub proves each change before you merge it, applies it to the test database when you do, and applies it to the real one when you release. You set this up once, before your first release with a database.

On GitHub, open **Settings**, **Secrets and variables**, **Actions**, and add:

| Under     | Name                     | What it is                                                       |
| --------- | ------------------------ | ---------------------------------------------------------------- |
| Variables | `STAGING_PROJECT_ID`     | The test project's ID: the first part of its address in Supabase |
| Variables | `PRODUCTION_PROJECT_ID`  | The real project's ID                                            |
| Secrets   | `STAGING_DB_PASSWORD`    | The test project's database password                             |
| Secrets   | `PRODUCTION_DB_PASSWORD` | The real project's database password                             |
| Secrets   | `SUPABASE_ACCESS_TOKEN`  | A Supabase access token, from your Supabase account              |

A site made before December 31, 2026 also needs two files. Copy `migrations.yml` and `release.yml` from `scripts/site-files/workflows/` to `.github/workflows/`.

**With one site and no test site,** put your one project in `STAGING_PROJECT_ID` and `STAGING_DB_PASSWORD`, and leave the two `PRODUCTION` names out. Every merge then applies its changes. The site is published at the same moment, so pages that need the change may fail for a few minutes.

If you write your own change, only add. To remove something, first release a version that no longer uses it. Then make a second change that removes it, with a line that says so: `-- removes: nickname`.

## Turn something off

Set it to `false`. Nothing of it is left in the site. Your accounts and their data stay until you delete them there.
