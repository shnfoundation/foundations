import type { ImageMetadata } from 'astro'

const files = import.meta.glob<{ default: ImageMetadata }>(
  '/src/content/images/**/*.{jpg,jpeg,png,webp,avif,gif,svg}',
  { eager: true },
)

/**
 * Finds an image by its file name in src/content/images/, so content never needs code to use one.
 * A name that starts with / is a file in public/, and is sent as it is.
 */
export function findImage(name: string): ImageMetadata | string {
  if (name.startsWith('/')) return name
  const found = files[`/src/content/images/${name}`]
  if (!found)
    throw new Error(
      `There is no image named "${name}" in src/content/images/. The images there are: ${
        Object.keys(files)
          .map(f => f.slice('/src/content/images/'.length))
          .join(', ') || 'none'
      }.`,
    )
  return found.default
}
