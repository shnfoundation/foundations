# The design

Ink on paper, with one lit indicator. The page is quiet and easy to read, and a single colour shows what a visitor can use.

To change the look of a site, edit `src/site/brand.css`. Everything here follows from it.

## Colours

Each colour has a light and a dark value. Contrast is measured by `npm run test:ui`, which fails if any text falls under 4.5:1.

| Name           | Light     | Dark      | Used for                                         | On paper, light | On paper, dark |
| -------------- | --------- | --------- | ------------------------------------------------ | --------------- | -------------- |
| `--ink`        | `#101418` | `#e8eaed` | Text                                             | 18.04:1         | 15.82:1        |
| `--ink-soft`   | `#5a6472` | `#99a2ad` | Quieter text: labels, dates, captions            | 5.85:1          | 7.37:1         |
| `--paper`      | `#fcfcfd` | `#0d1014` | The page                                         |                 |                |
| `--paper-sunk` | `#f1f3f5` | `#151a20` | Cards, bands and code                            |                 |                |
| `--island`     | `#1d568a` | `#5991c9` | The brand colour: links, buttons and focus rings | 7.44:1          | 5.73:1         |
| `--island-bg`  | `#e9f1f9` | `#182837` | Behind a control the pointer is on               |                 |                |
| `--rule`       | `#dde1e6` | `#262c33` | Thin lines, never text                           |                 |                |

The lowest pair is quieter text on a card in the light theme, at 5.39:1.

Messages have their own colours: `--success`, `--warning`, `--danger` and `--info`, each with a matching `-bg`. They are for notices only, never for branding.

## Rules

A test enforces the rules marked with a star.

- **The brand colour marks what a visitor can use.\*** Links, buttons and focus rings have it. Headings, borders and cards never do.
- **Text on the brand colour is `--paper`, not white.\*** The brand colour is light in the dark theme, where white would be too faint.
- **Nothing is wider than a 320 pixel screen.\*** Long words break, and wide tables and code scroll inside their own box.
- **Three kinds of type.** Inter for headings, the device's own font for reading, and a small capital mono for labels. There is no fourth.
- **One heading weight.** Inter comes as one 24 KB file at weight 600. A second weight is a second download.
- **Flat.** Areas are set apart by tone and a thin line. A shadow means something floats, such as the menu.
- **Titles are capitalized, labels are not.** `h1` to `h3` follow `--title-case`. `h4` to `h6` stay as typed.
- **Space between two parts belongs to the page,** not to either part.

## Sizes

- **Page width:** 80rem. Bands of colour run edge to edge, and their content keeps to that width.
- **Corners:** 8px, and 16px on pictures. The links on cards and tags are the one rounded pill.
- **Controls:** buttons, the menu button and the theme button are at least 44px high.
- **Hero headline:** `clamp(2.75rem, 6.6vw, 4.5rem)`.

## Parts

`src/core/ui/SECTIONS.md` lists every section a page can use. These are built with [Auk](https://github.com/shawn-sandy/auk) 0.1.0, whose styles are in `src/core/ui/auk/`:

- **Button:** buttons, and links that look like buttons
- **Box:** cards
- **Alert:** notices
- **Popover:** the menu

Auk has no part for the rest, so these are plain HTML: the header, footer, breadcrumbs, tags, contents list, post list, page numbers, theme button, hero, questions, opening hours, contact details, pictures and video.

Auk takes its colours from the block marked `auk theme` in `src/core/ui/styles/tokens.css`. To take a newer Auk, replace the files in `src/core/ui/auk/` and run `npm run test:ui`.
