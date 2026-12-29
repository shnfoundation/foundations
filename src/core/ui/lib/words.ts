// The small words around the content, such as "Menu" and "Next". A site translates them in
// src/content/words.json. A word it leaves out is in English, so an upgrade can add one safely.
import own from '../../../content/words.json'

const english = {
  skip: 'Skip to main content',
  menu: 'Menu',
  darkTheme: 'Dark theme',
  testSite: 'Test site',
  home: 'Home',
  breadcrumbs: 'You are here',
  onThisPage: 'On this page',
  latestPosts: 'Latest posts',
  tags: 'Tags',
  taggedWith: 'Posts about',
  readMore: 'Read more',
  previous: 'Previous',
  next: 'Next',
  pages: 'Pages',
  published: 'Published',
  updated: 'Updated',
  by: 'by',
  noPosts: 'Nothing here yet. Please come back soon.',
  phone: 'Phone',
  email: 'Email',
  address: 'Address',
  openingHours: 'Opening hours',
  days: 'Days',
  hours: 'Hours',
  playVideo: 'Play video',
  rights: 'All rights reserved.',
}

export const words: typeof english = { ...english, ...own }
