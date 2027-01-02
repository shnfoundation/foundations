# Set up your site

You need a GitHub account and a Netlify account. Both are free to start. You do not need to install anything if your agent works in the browser.

## 1. Put a copy online

1. Open [Foundations on GitHub](https://github.com/shnfoundation/foundations) and choose **Deploy to Netlify**.
2. Netlify asks to connect to GitHub. Say yes, and give your copy a name.
3. Wait about two minutes. Your copy is online at an address that ends in `.netlify.app`.

At first it shows the pages about Foundations itself. The next steps swap in a sample organization, Riverside Neighbors, and make it yours.

## 2. Make it yours

Open your copy in an agent and say **"Help me set up my site"**. It asks for:

- your organization's name, and one sentence about what you do
- your web address, or the `.netlify.app` one for now
- your phone, email, street address and opening hours. Each is optional, and all of it will be public.
- your main colour
- which pages you want

By hand: run `node scripts/setup-site.ts` once, first. It swaps in the sample and removes the files that only Foundations needs. It asks GitHub what Foundations shipped, so it needs to be online, and it keeps anything you have changed. Commit that. Then put your details in `site.config.ts`, and see [Change the look](change-the-look.md). To begin with one empty page instead of the sample, commit again and run `node scripts/start-blank.ts`.

**Privacy and terms.** Foundations' own privacy policy and terms are about Foundations, so setup removes them. Write yours as `src/content/pages/privacy.mdx` and `terms.mdx`, with a lawyer's help if you can. The footer and the sign-in forms link to them by themselves. You need them before you let people make accounts or send you messages.

## 3. Turn on the test site

This step is worth it: you see every change before anyone else does. If you want one site where every change goes live at once, skip it.

1. Make a branch named `production` from `main` on GitHub. Your agent can do this.
2. In Netlify, open your project, then **Project configuration**, **Build & deploy**, **Branches and deploy contexts**.
3. Set the production branch to `production`.
4. Under branch deploys, add `main`.

Now `main` is your test site, at `https://main--your-site.netlify.app`, and `production` is the real one. The test site has a "Test site" label and stays out of search engines.

## 4. Use your own web address

In Netlify, open **Domain management** and follow the steps there. Then change `url` in `site.config.ts` to the new address. If you have a test site, add its address too, or releases stop: `stagingUrl: 'https://main--your-site.netlify.app'`.

### Protect a domain from fake email

Do this if you own a domain such as `example.org` and **nobody sends email from it**: no mailbox and no newsletter ends in `@example.org`. If anyone does, leave these records to your email provider.

Two TXT records tell other mail servers what to do with fakes. Add them where your domain's nameservers point. In Netlify, open **Domains**, choose the domain, then **Add new record**.

| Record | Name     | Value                 | What it says                                                            |
| ------ | -------- | --------------------- | ----------------------------------------------------------------------- |
| SPF    | `@`      | `v=spf1 -all`         | No server may send mail as `example.org`                                |
| DMARC  | `_dmarc` | `v=DMARC1; p=reject;` | Refuse mail that shows `example.org` as its sender and fails the checks |

`@` means the domain itself. SPF checks a hidden return address, and DMARC checks the "From" line people see, so you want both. Keep only one SPF record on a name: if there is one, change it instead of adding another.

**Subdomains.** The SPF record covers `example.org` only, so the records Resend and Clerk ask for under names such as `mail.example.org` are left alone. DMARC is different: this rule also covers any subdomain that has no `_dmarc` record of its own. So before you add it, give every subdomain that sends mail its own record, as the [Clerk](clerk.md#4-the-real-site) and [Resend](resend.md#2-verify-your-domain) guides say. We have tried the SPF record, not `p=reject`.

**Before you ever send mail from `example.org` itself,** change both first. Put in the SPF value and the signing records your mail provider gives you, and set DMARC to `p=none` until you know mail arrives.

To check, run these on a Mac and look for your values. On Windows, use `nslookup -type=TXT` with the same names.

```bash
dig +short TXT example.org
```

```bash
dig +short TXT _dmarc.example.org
```

## 5. Let updates arrive

On GitHub, open **Settings**, **Actions**, **General**. At the bottom, tick **Allow GitHub Actions to create and approve pull requests**. New versions of Foundations then arrive as a pull request. Without it, you get an issue with a link.

## 6. Let GitHub check an agent's words

Skip this if your repository is private. In a public one, GitHub blocks the check on [words from an agent](everyday-changes.md#words-from-an-agent) until you allow it. Until then, every run of **Content check** says "startup failure" and nothing is checked.

On GitHub, open **Settings**. Under **Actions**, choose **Policies** and make a new policy:

- **Name:** Content check
- **Enforcement:** active
- **Workflows:** only `.github/workflows/content-check.yml`
- **Events:** allow only `pull_request_target`

Keep it to that one file. This kind of start is safe there, because the check only reads the change and cannot write anything. In another workflow it may not be.

Your agent can do this instead, if you say yes and it is signed in to GitHub as an admin of the repository. Put your own account and repository in place of `OWNER/REPOSITORY`:

```bash
gh api -X POST repos/OWNER/REPOSITORY/actions/policies -H "X-GitHub-Api-Version: 2026-03-10" --input - <<'JSON'
{
  "name": "Content check",
  "enforcement": "active",
  "conditions": { "workflow_path": { "include": [".github/workflows/content-check.yml"], "exclude": [] } },
  "rules": [{ "type": "restrict_action_events", "parameters": { "allowed_events": ["pull_request_target"] } }]
}
JSON
```

To see it work, look at the next pull request from a `content/` branch that changes a page or a post: **Content check** ends in a tick, or in a cross with the reason. To undo it, delete the policy.

## Working on your own computer

You need [Node](https://nodejs.org) 22.23.4 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open `http://localhost:4321`. A site with every extra off needs no keys and no `.env` file.

**If your agent works in a worktree** (a second copy of the project's folder, such as one under `.claude/worktrees/`), it reads the `.env` in that copy, not the one at the top of your project. A new worktree does not get your `.env`. Put the keys in the folder the agent is working in.

## If something goes wrong

| What you see                   | What to do                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------------- |
| "Please check site.config.ts"  | The lines under it name the setting and what is wrong with it.                                  |
| Netlify says the deploy failed | Open the deploy and read the last lines, or give them to your agent. Your site stays as it was. |
| "Port 4321 is in use"          | Another copy is running. Close it, or run `npm run dev -- --port 4322`.                         |
| "Unsupported engine"           | Your Node is too old. Install the newest one from nodejs.org.                                   |
| Keys in `.env` are "MISSING"   | The agent may be in a worktree, which has its own `.env`.                                       |
