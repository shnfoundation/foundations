import brand from '../../site/brand.css?raw'

/** The light version of a colour in brand.css. */
export const colour = (name: 'island' | 'paper'): string => {
  const [, light] = new RegExp(`--${name}:\\s*light-dark\\(\\s*(#[\\da-f]{6})`, 'i').exec(brand) ?? []
  if (!light) throw new Error(`Write --${name} in src/site/brand.css as light-dark(#7a1f3d, #e59ab2)`)
  return light
}
