import { defineSite } from './src/core/config/site.ts'

/**
 * Everything about your site that is not a page or a post.
 * Change the values, save, and the whole site follows.
 */
export default defineSite({
  name: 'Foundations',
  url: 'https://foundations.shninc.dev',
  description:
    'A free website for nonprofits and small businesses that you can run by talking to an AI agent.',
  language: 'en',

  menu: [
    { label: 'Home', href: '/' },
    { label: 'Features', href: '/features/' },
    { label: 'Get started', href: '/install/' },
    { label: 'About', href: '/about/' },
    { label: 'Blog', href: '/blog/' },
    { label: 'Services', href: '/services/', ifPage: 'services' },
    { label: 'Contact', href: '/contact/' },
  ],

  contact: {},

  // Extras. Each is off, and costs nothing until you turn it on.
  auth: false,
  database: false,
  logging: false,
  email: false,
  pwa: false,
})
