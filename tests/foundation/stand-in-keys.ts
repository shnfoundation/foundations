/**
 * A made-up value for every key a provider needs, so a site with extras on can be built where there are no
 * real keys. They open nothing. The workflows that check a site hold the same values, and a test compares them.
 */
export const standInKeys = {
  // The part after `pk_test_` is an address that does not exist, in the form Clerk uses.
  PUBLIC_CLERK_PUBLISHABLE_KEY: `pk_test_${btoa('stub.clerk.accounts.dev$')}`,
  CLERK_SECRET_KEY: 'stand-in-clerk-secret',
  SUPABASE_URL: 'http://127.0.0.1:9',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_stand-in',
  AXIOM_TOKEN: 'stand-in-axiom-token',
  AXIOM_DATASET: 'stand-in-dataset',
  RESEND_API_KEY: 'stand-in-resend-key',
  EMAIL_FROM: 'stand-in@example.org',
}
