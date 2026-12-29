import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

// What each kind of content may hold. Every field is one flat value with a description, because
// agents read this too. After a change, update cms-publish.json to match. A test compares them.

const words = z.string().trim().min(1, 'is empty')
const image = words.describe('File name of a picture in src/content/images/, such as market-day.webp')
const imageAlt = words.describe('What the picture shows, for people who cannot see it')
// An empty date would count as the year 1970.
const day = z.coerce.date().min(new Date('1990-01-01'), 'must be a day, such as 2027-01-05')
const needsAlt = {
  message: 'imageAlt is missing. Say what the picture shows, for people who cannot see it.',
  path: ['imageAlt'],
}

const pages = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/pages' }),
  schema: z
    .strictObject({
      title: words.describe('The name of the page. It shows at the top, in the browser tab and in search'),
      description: words.describe('One sentence about the page, for search and link previews'),
      image: image.optional(),
      imageAlt: imageAlt.optional(),
      draft: z.boolean().default(false).describe('Keeps the page off the site while true'),
    })
    .refine(page => !page.image || page.imageAlt, needsAlt),
})

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z
    .strictObject({
      title: words.describe('The headline of the post'),
      description: words.describe('One or two sentences that make someone want to read it'),
      date: day.describe('The day it is published, such as 2027-01-05'),
      updated: day.optional().describe('The day it last changed in a way readers should know'),
      author: words.optional().describe('Who wrote it'),
      tags: z
        .array(words.regex(/[\p{L}\p{N}]/u, 'needs a letter or a number'))
        .default([])
        .describe('A few topics, such as volunteers or events'),
      image: image.optional(),
      imageAlt: imageAlt.optional(),
      draft: z.boolean().default(false).describe('Keeps the post off the site while true'),
    })
    .refine(post => !post.image || post.imageAlt, needsAlt),
})

export const collections = { pages, posts }
