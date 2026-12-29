import rss from '@astrojs/rss'
import { site } from 'virtual:foundations'
import { getPosts, hasBlog, postAddress } from './content.ts'

/** The feed that news readers follow. */
export async function feed(): Promise<Response> {
  const posts = (await hasBlog()) ? await getPosts() : []
  return rss({
    title: site.name,
    description: site.description,
    site: site.url,
    items: posts.map(({ data, ...post }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.date,
      link: postAddress({ ...post, data }),
      categories: data.tags,
    })),
    customData: `<language>${site.language}</language>`,
  })
}
