---
name: customize-design
description: Gives a Foundations site its own colours, font, corners and icon in both the light and dark theme, and measures that every text stays easy to read. Use for "use our brand", "change the colours", "use our font", "make it look like our logo" or "change the design".
license: MIT
---

# Change the look

The steps are in `docs/guides/change-the-look.md`, and `DESIGN.md` says what each colour is for. Change only `src/site/brand.css`, `src/site/fonts/` and `public/`. Never edit `src/core/`: an upgrade would clash with it.

## Steps

1. **Ask for one thing:** their main colour, or a logo to read it from. Ask about a font or corners only if they bring it up. Work out the rest.

2. **Choose the pairs.** For `--island`, use their colour for the light theme and a lighter tint of the same hue for the dark one. For `--island-bg`, use a very pale tint and a very dark shade. Leave the greys alone unless they ask.

3. **Measure before you edit:** `node scripts/contrast.ts '#7a1f3d' '#fcfcfd'`. In the light theme, `--island` must reach 4.5 on `--paper`, `--paper-sunk` and `--island-bg`. In the dark theme it must reach 4.5 on the dark values of the same three.

   If their colour is too faint, use a darker shade of it and say why: "Your yellow is too pale to read as text, so links use a deeper gold. The bright one still works in your logo."

4. **Edit `src/site/brand.css`.** Keep every name. Write colours as `#` and six digits.

5. **Check.** `node scripts/contrast.ts` must say `ok` on every line. Then run `npm run test:ui` if a browser for tests is installed (`npx playwright install chromium`). If it is not, say that this check did not run.

6. **Show them** the home page and a post, in light and dark. Look at it yourself first.

## Rules

- The brand colour is for things people can use: links, buttons, focus outlines. Never for headings, borders or backgrounds. A test checks this.
- Text on the brand colour is `--paper`, never white.
- One heading font, one weight. Each extra one makes every page slower.
- A font needs a licence that allows use on websites. Ask where it came from.

`DESIGN.md` describes the colours Foundations came with. Leave it: `brand.css` is what counts. Recolour `public/favicon.svg` to match, and say that it is still the sample shape until they give you a logo.

Tell them which colours changed and the lowest contrast you measured. If they want something the design does not allow, say so and offer the closest thing.
