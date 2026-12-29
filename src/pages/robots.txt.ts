import { site } from 'virtual:foundations'

// The test site is kept out of search by a tag on each page, which only works if it can be read.
export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap-index.xml\n`)
