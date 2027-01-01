# Foundations

A fast, accessible website for a nonprofit or a small business, that you can run by talking to an AI agent.

SHN Inc. is pronounced S-H-N Inc.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/shnfoundation/foundations)

- **Start for free, with nothing to set up.** Your site needs no database and no keys.
- **Say what you want.** "Change our hours to 10 to 4." "Make a page about our volunteer program." An agent such as Claude Code does it, and you look before it goes live.
- **Try it before anyone sees it.** Changes show on a test site first. The real one changes only when you release it, and one step takes you back.
- **Add more when you need it.** Sign-in with roles, a contact form, error reports and phone install are switches. What is off is not in your site at all.
- **Stay up to date.** New versions arrive by themselves and never change your words, colours or settings.
- **Easy for everyone.** Every page is checked for keyboard use, small screens and readable colours, in light and dark.

## Start

1. Press the button above. It makes your own copy and puts it online.
2. Open your copy in an agent and say **"Help me set up my site"**.

[The guides](docs/guides/README.md) have every step in plain words, with or without an agent.

Need help installing, or want more? [See our services](https://foundations.shninc.dev/services/).

## For developers

You need Node 22.23.4 or newer.

```bash
npm install
```

```bash
npm run dev
```

| Command                 | What it does                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run check`         | Types, lint, tests and a build. Everything that must pass.                                               |
| `npm run test:builds`   | Builds whole sites with other settings. Only for work on Foundations itself                              |
| `npm run test:database` | Tests sign-in, roles and database releases on real databases. Needs Docker and the Supabase command line |
| `npm run test:ui`       | Checks every page in a real browser. Once first: `npx playwright install chromium`                       |
| `npm run content:check` | Checks the pages and posts                                                                               |
| `npm run status`        | What is on, and which keys are missing                                                                   |
| `npm run upgrade`       | Moves a site to the next version of Foundations                                                          |

- [How it is built](docs/architecture.md), with how to add a provider, a feature or a React component
- [The design](DESIGN.md)
- [Changes in each version](CHANGELOG.md)

Built with [Astro](https://astro.build) and parts from [Auk](https://github.com/shawn-sandy/auk). MIT license.
