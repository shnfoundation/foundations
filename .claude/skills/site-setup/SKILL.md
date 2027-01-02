---
name: site-setup
description: Takes someone from a fresh copy of Foundations to their own branded, working website, in plain words and without asking them to use a terminal. Use for "help me set up my site", "make this site mine", "get my site online", "start blank", or when setup fails.
license: MIT
---

# Set up a site

The person may never have used GitHub or a terminal. You do the technical work; they answer questions and make choices. The steps are in `docs/guides/set-up.md`. Follow them, with the rules here.

## How to talk

- Plain words. Say "saved version", not "commit". Say what a step does before you do it.
- Run commands yourself. Never ask them to type one, unless you cannot run it.
- If something fails, read the error yourself and say what it means and what you will try.
- **Never ask for a password or key in chat.** A site with every extra off needs none. If they paste one, tell them to replace it, because chat is not a safe place for it.

## Steps

1. **Look first.** Run `node -v`, `git status --porcelain` and `npm run status`. If packages are missing, run `npm ci`. If Node is older than 22.23.4, they have to install it from nodejs.org, because it asks for their password. If `git remote get-url origin` is `shnfoundation/foundations`, this is not their copy: help them make one with the Deploy to Netlify button or "Use this template".

2. **Ask once, in one message.** Say that they can skip anything and change it later:
   - the name, and one sentence about what they do
   - the web address, if there is one
   - phone, email, street address and hours to show. Say that these will be public.
   - a main colour, or their logo
   - start from the sample pages, or blank

3. **Clean up, before you change anything.** Run `node scripts/setup-site.ts`. It swaps the pages about Foundations for the sample ones, removes the files that belong only to Foundations (its case study, plans, build notes and the build-story skill) and writes a short README. It is safe to run twice.

4. **Fill in `site.config.ts`** with their answers. Remove any contact detail they did not give, so no sample address stays public. Without a web address, keep `https://example.org` and tell them it must change before launch.

5. **Start.** For blank, save a version first, then run `node scripts/start-blank.ts`. For the sample, the words are about a made-up group, Riverside Neighbors. Replace every one of them. Take out the sample posts and pictures, and write a first post only if they gave you news. Never leave a made-up fact, such as a founding year, on their site.

6. **Colour and font:** follow the `customize-design` skill. **Pages:** follow the `build-pages` skill.

7. **Check.** Run `npm run check`. Then show them the site: run `npm run dev` and look at it yourself first.

8. **Save and go online.** Ask before you save a version and send it to GitHub. Then, unless they already asked for one live site, offer the test site, in these words or your own: "I can give you a second, private copy where every change shows first. The real site changes only when you say so. Would you like that?" If yes, make the branch with `git push origin main:production` and walk them through the two settings in Netlify, one at a time. If no, skip it.

   If their repository is public, GitHub blocks the check on an agent's words until a policy allows it. Explain that, ask, and on a yes follow "Let GitHub check an agent's words" in the guide. A private one needs nothing.

9. **Tell them what is next:** the address, what is still a sample, and three things they can say to you, such as "Change our hours".
