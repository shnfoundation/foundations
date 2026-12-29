import { defineSite } from './src/core/config/site.ts'

/**
 * Everything about your site that is not a page or a post.
 * Change the values, save, and the whole site follows.
 */
export default defineSite({
  name: 'Riverside Neighbors',
  url: 'https://example.org',
  description: 'A food pantry, a garden and a Saturday market for everyone in town.',
  language: 'en',

  menu: [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about/' },
    { label: 'Blog', href: '/blog/' },
    { label: 'Contact', href: '/contact/' },
  ],

  contact: {
    email: 'hello@example.org',
    phone: '(555) 010-0100',
    address: ['123 Main Street', 'Your Town, ST 00000'],
    hours: [
      { days: 'Monday to Friday', hours: '9 am to 5 pm' },
      { days: 'Saturday and Sunday', hours: 'Closed' },
    ],
  },

  // Extras. Each is off, and costs nothing until you turn it on.
  auth: false,
  database: false,
  logging: false,
  email: false,
  pwa: false,
})
