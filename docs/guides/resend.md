# Set up Resend

Resend sends the messages from your contact form. They arrive at `contact.email` in `site.config.ts`. Resend has its own prices, so look first. You need a domain you own, where you can add DNS records.

## 1. Make an account

Sign up at [resend.com](https://resend.com).

## 2. Verify your domain

One domain serves both your test site and your real site.

1. Open **Domains**, **Add domain**. A subdomain such as `mail.example.org`, or your site's own address, keeps these records apart from your other email.
2. Add the records Resend shows where your domain's nameservers point. That is not always where you bought the domain. In Netlify, leave the project, open **Domains**, choose the domain, then **Add new record**.
   - Type only the part before your domain. For `resend._domainkey.app.example.org`, enter `resend._domainkey.app`.
   - Netlify cannot edit a record. Delete it and add it again.
   - You do not need the record for receiving email.
   - Give the sending name its own DMARC record too: a TXT record named `_dmarc.mail` for `mail.example.org`, with `v=DMARC1; p=none;`. If that name already has one, such as the one Clerk asked for, keep it and add nothing. See [email protection](set-up.md#protect-a-domain-from-fake-email).
3. Click **I've added the records** and wait for **Verified**. It can take minutes or hours.

## 3. Make the keys

In **API Keys**, create two keys, each with **Sending access** only, limited to your domain: one for testing, one for the real site. Each is shown once, so save it in your password manager.

| Key              | What it is                                                                    |
| ---------------- | ----------------------------------------------------------------------------- |
| `RESEND_API_KEY` | The key from Resend. Keep it secret                                           |
| `EMAIL_FROM`     | The address messages come from, on the domain you verified. It needs no inbox |

## 4. Turn it on and test

1. Put the test key and `EMAIL_FROM` in the file named `.env` on your computer. If you have no `.env` yet, copy `.env.example`; if you have one, add to it.
2. In Netlify, under **Project configuration**, **Environment variables**, add both for **Deploy Previews** and **Branch deploys**. Tick **Contains secret values** for the key.
3. In `site.config.ts`, set `email: 'resend'` and check `contact.email`. See [Turn on extras](turn-on-features.md). **A site that shares the template's code** never changes `site.config.ts`: set `email=resend` in the `SITE_SWITCHES` variable instead, as [Turn on for one site only](turn-on-features.md#turn-on-for-one-site-only) says.
4. `npm run` commands need the site [on your computer](set-up.md#working-on-your-own-computer), or your agent can run them. Run `npm run status`, then `npm run dev`. Send a message from the contact page. Look in the inbox of `contact.email`, and in spam.
5. Put the switch live: ask your agent to merge the `site.config.ts` change into `main`. That updates the test site. Add its test keys in Netlify first, or the build stops. Then send one from your test site.

**No domain yet?** Set `EMAIL_FROM` to `onboarding@resend.dev`. For this, skip step 2 and make a **Sending access** key for all domains. It only delivers to the address your Resend account is signed up with, so `contact.email` must be that address while you test.

## 5. The real site

In Netlify, add the real key and `EMAIL_FROM` for **Production** only. Publish a new deploy. Then release, as [Test and release](test-and-release.md) says. With one site and no `production` branch, merging is already live, so add these values before you merge. Send a message from the real contact page, and check it arrives. Replying to it writes to the visitor.

## Common traps

| What happens                                | Why, and what to do                                                                             |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| The page says the message could not be sent | Wrong key, or `EMAIL_FROM` is not on the verified domain. Resend's **Logs** show what it got.   |
| It never verifies                           | A record name has your domain in it twice, or the record is where the nameservers do not point. |
| Nothing arrives                             | Look in spam, and check `contact.email`.                                                        |
| It asks you to wait                         | One visitor may send a few messages in ten minutes. That stops spam.                            |
| The contact page shows no form              | The switch is not on, or the site was not deployed again.                                       |

If a key leaks, delete it in Resend, make a new one and update Netlify.
