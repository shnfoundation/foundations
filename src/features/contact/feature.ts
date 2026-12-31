import { defineFeature } from '../../core/features.ts'

const file = (name: string) => new URL(name, import.meta.url)

export default defineFeature({
  name: 'contact',
  needs: ['email'],
  pages: [
    // Receives the form, and shows it again with what was typed when something is wrong.
    { pattern: '/contact/send', entrypoint: file('./send.astro'), server: true, unlisted: true },
    { pattern: '/contact/sent', entrypoint: file('./sent.astro'), unlisted: true },
  ],
  sections: [
    {
      name: 'ContactForm',
      description: 'A form that sends a message to the address in site.config.ts. Contact already shows it.',
      entrypoint: file('./ContactForm.astro'),
    },
  ],
})
