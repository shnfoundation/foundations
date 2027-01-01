// Reads the site's content. Every list of posts comes from here, so a draft cannot slip into one.
import { type CollectionEntry, getCollection, getEntry } from 'astro:content'
import type { GetStaticPathsOptions } from 'astro'
import { featureMenu, site } from 'virtual:foundations'
import { words } from './words.ts'

export type Page = CollectionEntry<'pages'>
export type Post = CollectionEntry<'posts'>

/** Pages with their own layout. Their words are still in src/content/pages/. */
const special = ['blog', 'tags', '404']
const PER_PAGE = 10

export const address = (page: Page): string => (page.id === 'home' ? '/' : `/${page.id}/`)
export const postAddress = (post: Post): string => `/blog/${post.id}/`
export const tagSlug = (tag: string): string =>
  tag
    .normalize('NFD')
    // Accents on Latin letters go. In other scripts such marks are part of the word.
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
    .replace(/^-|-$/g, '')
export const tagAddress = (tag: string): string => `/tags/${tagSlug(tag)}/`

// Dates in content have no time, so they are read and shown in UTC. Otherwise a day could shift.
export const showDate = (date: Date): string =>
  new Intl.DateTimeFormat(site.language, { dateStyle: 'long', timeZone: 'UTC' }).format(date)

/** Newest first. Two posts from one day keep the same order in every list. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !data.draft)
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id))
}

export async function getPage(id: string): Promise<Page | undefined> {
  const page = await getEntry('pages', id)
  return page?.data.draft ? undefined : page
}

/** The menu, without the items whose page is not here. */
export async function getMenu() {
  const items = [...site.menu, ...featureMenu]
  const shown = await Promise.all(
    items.map(async item => !item.ifPage || Boolean(await getPage(item.ifPage))),
  )
  return items.filter((_, i) => shown[i])
}

/** The privacy policy and terms, for the pages that exist. The footer and sign-in link to them. */
export const getLegalPages = async (): Promise<Page[]> =>
  (await Promise.all(['privacy', 'terms'].map(getPage))).filter(page => page !== undefined)

/** The site has a blog when it has a page named blog. */
export const hasBlog = async (): Promise<boolean> => Boolean(await getPage('blog'))

export async function getTags(): Promise<{ name: string; slug: string; posts: Post[] }[]> {
  const tags = new Map<string, { name: string; slug: string; posts: Post[] }>()
  for (const post of await getPosts())
    for (const name of post.data.tags) {
      const slug = tagSlug(name)
      const tag = tags.get(slug) ?? { name, slug, posts: [] }
      if (!tag.posts.includes(post)) tag.posts.push(post)
      tags.set(slug, tag)
    }
  return [...tags.values()].sort((a, b) => a.name.localeCompare(b.name, site.language))
}

export async function pagePaths() {
  const pages = await getCollection('pages', ({ id, data }) => !data.draft && !special.includes(id))
  return pages.map(page => ({
    params: { slug: page.id === 'home' ? undefined : page.id },
    props: { page },
  }))
}

export async function blogPaths({ paginate }: GetStaticPathsOptions) {
  const page = await getPage('blog')
  return page ? paginate(await getPosts(), { pageSize: PER_PAGE, props: { intro: page } }) : []
}

export async function postPaths() {
  if (!(await hasBlog())) return []
  return (await getPosts()).map(post => ({ params: { post: post.id }, props: { post } }))
}

export async function tagPaths() {
  const page = await getPage('tags')
  if (!page || !(await hasBlog())) return []
  const tags = await getTags()
  return [
    { params: { tag: undefined }, props: { page, title: page.data.title, tags } },
    ...tags.map(tag => ({
      params: { tag: tag.slug },
      props: { page, title: `${words.taggedWith} ${tag.name}`, tags: [tag] },
    })),
  ]
}
