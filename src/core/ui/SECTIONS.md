# Page sections

Written by `npm run sections` from the files in `src/core/ui/sections/`. Do not edit it here.

Use a section by name in any `.mdx` file in `src/content/`. Nothing needs to be imported. Pictures are named by their file in `src/content/images/`. Plain paragraphs, headings, lists and links work between sections too.

## CallToAction

A band that asks for one thing, such as donating or signing up.

- `title` (needed, string): The heading: what you are asking.
- `text` (optional, string): One or two sentences on why.
- `buttonLabel` (needed, string): What the button says.
- `buttonHref` (needed, string): Where the button goes: a page here, or a full address such as your donation page.
- `ifPage` (optional, string): The name of a page. The band shows only while that page exists.

## Card

One item inside Cards. Write its sentence or two inside.

- `title` (needed, string): The name of the item.
- `href` (optional, string): Where it links to.
- `linkLabel` (optional, string): What the link says. Without it, the link says "Read more".
- `image` (optional, string): A picture, by its file name in src/content/images/
- `imageAlt` (optional, string): What the picture shows. Needed with a picture.
- Content goes between the tags.

## Cards

A group of short items, such as programs or services. Put one Card inside for each.

- `title` (optional, string): The heading above the group.
- `look` (optional, `cards` or `rows`): `cards` are boxes side by side. `rows` are smaller, with a thin line above each.
- Content goes between the tags.

## Contact

How to reach you: phone, email and address, from site.config.ts. With email on, also a contact form.

- `title` (optional, string): The heading.
- `form` (optional, boolean): `false` leaves out the contact form.

## Figure

A picture on its own, with a caption if you like.

- `image` (needed, string): The file name in src/content/images/
- `imageAlt` (needed, string): What the picture shows.
- `caption` (optional, string): Words under the picture.

## Hero

The opening of a page: a large headline, a sentence and up to two buttons, with a picture beside it if you like. Use it once, first on the page.

- `title` (needed, string): The headline. Short works best.
- `eyebrow` (optional, string): A few words above the headline.
- `text` (optional, string): One or two sentences under the headline.
- `buttonLabel` (optional, string): What the main button says.
- `buttonHref` (optional, string): Where the main button goes.
- `secondLabel` (optional, string): What the second button says.
- `secondHref` (optional, string): Where the second button goes.
- `image` (optional, string): A picture, by its file name in src/content/images/
- `imageAlt` (optional, string): What the picture shows. Needed with a picture.
- `imageStill` (optional, string): For a picture that moves: the file name of a still one, for people who ask for less motion.
- `imageLabel` (optional, string): A few words above the picture.

## LatestPosts

The newest posts from the blog. It shows nothing until there is one.

- `title` (optional, string): The heading. Without it, the heading is "Latest posts".
- `count` (optional, number): How many to show.

## Notice

A short message that stands out, such as a holiday closing.

- `text` (needed, string): The message.
- `kind` (optional, `info` or `success` or `warning` or `error`): `error` is only for something urgent, because screen readers interrupt to say it.

## OpeningHours

Your opening hours, from the contact details in site.config.ts.

- `title` (optional, string): The heading. Without it, the heading is "Opening hours".
- `note` (optional, string): A line under the hours, such as a holiday closing.

## Question

One question inside Questions. Write the answer inside.

- `question` (needed, string): The question, as a visitor would ask it.
- `open` (optional, boolean): Shows the answer from the start.
- Content goes between the tags.

## Questions

Questions and answers that open when someone picks one. Put one Question inside for each.

- `title` (optional, string): The heading above the questions.
- Content goes between the tags.

## Text

A heading with ordinary writing under it. Write paragraphs, lists and links inside.

- `title` (optional, string): The heading.
- `look` (optional, `plain` or `band`): `band` puts it on a quiet background that runs across the page.
- Content goes between the tags.

## TextWithImage

Writing with a picture beside it. Write the paragraphs inside.

- `title` (needed, string): The heading.
- `image` (needed, string): A picture, by its file name in src/content/images/
- `imageAlt` (needed, string): What the picture shows.
- `imageSide` (optional, `left` or `right`): The side the picture is on.
- `buttonLabel` (optional, string): What the button says.
- `buttonHref` (optional, string): Where the button goes.
- Content goes between the tags.

## Video

A YouTube video. Nothing loads from YouTube until someone presses play.

- `id` (needed, string): The part of the video's address after v=
- `title` (needed, string): What the video is called.
- `image` (optional, string): A picture to show before it plays, by its file name in src/content/images/
