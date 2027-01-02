---
status: approved
created: 2026-12-29
updated: 2027-01-02
repo: shnfoundation/foundations
priority: Medium
difficulty: Small
artifact: ce3d82d3-a58c-4fd4-8ed5-3128785fd2b1
published: 5cf2430892ce
---

# Implementation brief: Foundations on foundations.shninc.dev

**View:** [published page](https://claude.ai/artifact/SU7RxCQPJGwZova3GSCfy2)

SHN Inc. is pronounced S-H-N Inc.

**Goal:** Put the Foundations site at `https://foundations.shninc.dev` with the fewest steps, and leave the rest of `shninc.dev` free for later development work.

## Where things stand (2026-12-29)

`shninc.dev` now uses Netlify DNS. Checked with `dig` against 1.1.1.1, 8.8.8.8 and `dns1.p06.nsone.net`, in the Netlify connector and in a browser.

| What | Now |
| --- | --- |
| Nameservers | `dns1` to `dns4.p06.nsone.net` |
| DNSSEC | Off (no DS record) |
| `shninc.dev` and `www` | Point to Netlify (`98.84.224.111`, `18.208.88.157`) |
| Primary domain of `shn-foundations` | **`shninc.dev`, the apex** |
| `https://shninc.dev` | Certificate error when checked |
| `foundations.shninc.dev` | No record yet |
| SPF text record `v=spf1 -all` | **Gone** since the move |
| `production` branch | Does not exist, so the real site is a 404 |
| GitHub variable `SITE_URL` | Not set |
| Staging, `main--shn-foundations.netlify.app` | Works: `abcfdab`, stage `staging` |

Before the move: Squarespace nameservers, DNSSEC on (key tag 49664), apex on `198.185.159.144`, `198.185.159.145`, `198.49.23.144`, `198.49.23.145`, `www` to `ext-sq.squarespace.com`, TXT `v=spf1 -all`, no MX or CAA.

**Scope:**

- A `production` branch, so the real site has something to serve.
- `foundations.shninc.dev` as the primary domain of `shn-foundations`.
- `shninc.dev` and `www` removed from that site, so the apex stays free.
- The SPF text record put back.
- The GitHub variable `SITE_URL`, with each check's result recorded.

**Constraints:**

- Do not change nameservers or DNSSEC. Do not delete the DNS zone.
- No code changes. `site.config.ts` stays `https://example.org`, because every new site starts as a copy of it. Do not add `stagingUrl` there.
- `SITE_URL` is the `.netlify.app` address, not the new domain: with a custom domain the release script stops unless `stagingUrl` is set.
- Do not protect the `production` branch: the Release action pushes to it.
- A staging subdomain is optional and not part of the checks. `main--shn-foundations.netlify.app` needs no setup.
- Not in scope: `shninc.ai`, PR #6.

**Developer handoff:**

Before starting:

- [ ] Decide whether the apex should stay on Foundations. This brief assumes not; if it should, skip step 3.
- [ ] Do steps 1 to 4 (click by click, under Delivery).

Before merging:

- [ ] Open `https://foundations.shninc.dev` on your phone.

**Acceptance criteria:**

- [ ] `https://shn-foundations.netlify.app/version.json` shows stage `production` and the commit of `origin/production`.
- [ ] `dig` shows `foundations.shninc.dev` resolving and `v=spf1 -all` on `shninc.dev`, and neither the apex nor `www` serves this site.
- [ ] `https://foundations.shninc.dev/version.json` loads with a valid certificate and the same commit and stage as the first check.
- [ ] The home page there has no "Test site" label and no `noindex` tag, and a made-up path returns 404.
  Note, 2027-01-02: the live site is hidden from search engines on purpose until Shawn launches it, so a `noindex` tag there is expected until then. At launch, take the search tag off and check the live pages.
- [ ] `https://main--shn-foundations.netlify.app/` still shows stage `staging`, the label and `noindex`.
- [ ] The Release action, run from `main` with "Show what would go live", ends with "Nothing to release".

**Verification:** Open `https://foundations.shninc.dev`, check the certificate, click through Home, About, Blog and Contact, then open the staging address and compare. Anyone can repeat the `dig` and `version.json` checks.

**Delivery:** No pull request for the deployment itself. The approved brief is saved in `docs/devrelay/` with the results of each check.

## Steps

Button names may differ slightly. You need no subdomain experience.

**1. Shawn: check the Netlify branches.**

1. Open `https://app.netlify.com/projects/shn-foundations`.
2. Click **Project configuration**, **Developer settings**, **Continuous deployment**, **Branches and deploy contexts**, then **Configure**.
3. Check that **Production branch** is `production` and branch deploys include `main`. If not, fix them and click **Save**.

**2. Shawn: add the subdomain.** Netlify creates its DNS record itself.

1. In the project, click **Domain management**.
2. Under **Production domains**, click **Add domain alias** (it may say **Add a domain**).
3. Type `foundations.shninc.dev` and confirm.
4. Next to it, click **Options**, then **Set as primary domain**.

**3. Shawn: free the apex.**

1. Next to `shninc.dev`, click **Options** and remove it from the project.
2. Do the same for `www.shninc.dev`, if it is listed.
3. Do not delete the DNS zone. If the only choice is to delete the zone, stop and tell the agent.

**4. Shawn: put the SPF record back.** It says no mail is sent from this domain, which makes forged email easier to reject.

1. Go to your team's **Domains** page and click **shninc.dev**.
2. Under **DNS records**, click **Add new record**.
3. Fill in the fields and click **Save**.

| Field | Value |
| --- | --- |
| Record type | `TXT` |
| Name | `@`, or leave empty (the domain itself) |
| Value | `v=spf1 -all` |

**5. Agent, after your yes: create the branch and set the variable.** The push publishes the current `main` to the real address.

```bash
git fetch origin && git push origin origin/main:refs/heads/production
```

```bash
gh variable set SITE_URL --repo shnfoundation/foundations --body "https://shn-foundations.netlify.app"
```

**6. Wait for the certificate.** Netlify issues it by itself. DNS changes usually take a few hours at most, sometimes up to two days.

**7. Agent: run the acceptance checks** and record the results.

**Optional, later: a staging address.** In **Domain management**, under **Branch subdomains**, click **New subdomain** and pick `main`. It becomes `main.foundations.shninc.dev`. Do this after step 5.

## Rollback

- **Subdomain:** set another domain as primary or remove `foundations.shninc.dev` from the project. Both `.netlify.app` addresses keep working.
- **Back to Squarespace:** at Squarespace, switch `shninc.dev` to the default nameservers, accept the prompt to turn DNSSEC on again, and check the "Before the move" values.
- **Bad content:** publish an earlier deploy from Netlify's Deploys list.

## Known limits

- The live site shows the sample organization, Riverside Neighbors. It is open to search engines, and its canonical links and sitemap point to `example.org`. Fixing that is a code change.
  Note, 2027-01-02: it is now hidden from search engines on purpose until Shawn launches it.
- A real release and undo are not tested here: right after step 5 there is nothing to release.

## Netlify behavior

From the official docs: [DNS records](https://docs.netlify.com/manage/domains/configure-domains/dns-records/) (created when you assign a domain), [adding a record](https://docs.netlify.com/manage/domains/manage-domains/manage-dns-records/), [primary domain](https://docs.netlify.com/manage/domains/configure-domains/add-a-domain-alias/), [branch subdomains](https://docs.netlify.com/manage/domains/manage-domains/manage-domains-for-branch-deploys/), [HTTPS](https://docs.netlify.com/manage/domains/secure-domains-with-https/https-ssl/).

**Not verified:**

- The clicks to remove a domain from a project, and what happens to its records.
- Why `shninc.dev` had a certificate error, and how long certificates take. If it persists on the new address, look under **Domain management**, **HTTPS**.
- Whether Netlify DNS supports DNSSEC. Leave it off.
- The current Netlify branch settings. Step 1 shows them.
- A branch subdomain under a subdomain (`main.foundations.shninc.dev`): the docs give the form, not this exact case.

**Approval:** Approved 2026-12-29.
