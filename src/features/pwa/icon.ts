// The icons a phone asks for, drawn from the site's own icon in public/favicon.svg.
import type { APIRoute, GetStaticPaths } from 'astro'
import sharp from 'sharp'
import icon from '../../../public/favicon.svg?raw'
import { colour } from './colours.ts'

/** `part` is how much of the square the icon fills. A phone may cut a circle from the ones that are not full. */
const sizes = {
  192: { size: 192, part: 1 },
  512: { size: 512, part: 1 },
  maskable: { size: 512, part: 0.7 },
  apple: { size: 180, part: 0.8 },
}

export const getStaticPaths = (() =>
  Object.entries(sizes).map(([name, props]) => ({ params: { name }, props }))) satisfies GetStaticPaths

export const GET: APIRoute<(typeof sizes)[keyof typeof sizes]> = async ({ props: { size, part } }) => {
  const inside = Math.round(size * part)
  const drawn = await sharp(Buffer.from(icon), { density: 1200 })
    .resize(inside, inside, { fit: 'contain', background: '#0000' })
    .png()
    .toBuffer()
  const fill = part < 1 ? colour('island') : 'none'
  const square = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="${fill}"/></svg>`
  const png = await sharp(Buffer.from(square))
    .composite([{ input: drawn }])
    .png()
    .toBuffer()
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } })
}
