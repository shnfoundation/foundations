/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Marks everything one visit caused, so an error can be traced. Not set on pages built ahead of time. */
    requestId?: string
    /** Who is signed in. `null` is nobody. */
    session?: import('./adapters/auth/contract').Session | null
  }
}

/** The chosen provider for each switch, or the empty `none` version. See src/core/routes.ts. */
declare module '#auth' {
  const adapter: import('./adapters/auth/contract').AuthAdapter
  export default adapter
}
/** The account menu in the header. It draws nothing when sign-in is off. */
declare module '#auth/AccountMenu.astro' {
  const AccountMenu: (props: Record<string, never>) => unknown
  export default AccountMenu
}
declare module '#database' {
  const adapter: import('./adapters/database/contract').DatabaseAdapter
  export default adapter
}
declare module '#logging' {
  const adapter: import('./adapters/logging/contract').LoggingAdapter
  export default adapter
}
declare module '#email' {
  const adapter: import('./adapters/email/contract').EmailAdapter
  export default adapter
}

declare module 'virtual:foundations' {
  export const site: import('./core/config/site').Site
  export const stage: import('./core/config/env').Stage
  export const settings: Record<string, unknown>
  export const featureMenu: import('./core/config/site').MenuItem[]
  /** The role each protected page asks for, by its address without the outer slashes. */
  export const pageRoles: Partial<Record<string, import('./adapters/auth/contract').Role>>
}
/** What features that are on add to the head of every page, and to the end of its content. */
declare module 'virtual:foundations/head' {
  const parts: ((props: Record<string, never>) => unknown)[]
  export default parts
}
declare module 'virtual:foundations/end' {
  const parts: ((props: Record<string, never>) => unknown)[]
  export default parts
}
/** Page sections brought by features that are on, by name. */
declare module 'virtual:foundations/sections' {
  export const sections: Record<string, (props: Record<string, unknown>) => unknown>
}
