/**
 * Thrown when a service cannot answer, or is switched off. It never means "no".
 * Protected pages must refuse when they meet it.
 */
export class Unavailable extends Error {
  override name = 'Unavailable'
  constructor(what: string, options?: ErrorOptions) {
    super(`${what} is not available`, options)
  }
}
