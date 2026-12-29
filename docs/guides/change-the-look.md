# Change the look

Everything you would change is in `src/site/brand.css`. `DESIGN.md` explains what each colour is for.

## Colours

Each line has two colours: the first for the light theme, the second for the dark one.

```css
--island: light-dark(#0b6070, #6bb9c9);
```

`--island` is your brand colour. It marks what people can use: links, buttons and the outline around a chosen control. Start there. In most cases it is the only one you need, with its pale version, `--island-bg`.

- **Light theme:** your brand colour, dark enough to read on white.
- **Dark theme:** a lighter tint of the same colour.

A yellow or a pastel is too faint for text. Use a darker shade of it here, and keep the bright one for your logo.

Check it before and after:

```bash
node scripts/contrast.ts '#7a1f3d' '#fcfcfd'
```

```bash
node scripts/contrast.ts
```

Every line must say `ok`. That is 4.5:1, the lowest that people with weaker sight can read. Write colours as `#` and six digits, or this check cannot read them.

## Font

1. Put the font file in `src/site/fonts/`. It must be `.woff2`, and its licence must allow use on a website.
2. In `src/site/brand.css`, change the name and file under `@font-face`, and put the name first in `--font-display`.
3. If the font is not weight 600, change `font-weight` there too.

This font is for headings. Everything else uses the font of the visitor's own device, so pages load fast.

## Corners and capitals

- `--radius` is the roundness of cards and buttons. `0` is square.
- `--title-case: none` keeps headings as you type them.

## Icon

Replace `public/favicon.svg` with your own. It is the small picture in the browser tab.

## Look at it

Run `npm run dev` and look at the home page and a post, in light and dark, and in a narrow window. The button at the top right changes the theme.
