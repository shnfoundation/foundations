// A real Supabase with Foundations' tables, which accepts tokens signed by the stand-in for Clerk.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { FOLDER, LocalDatabase } from '../../scripts/migrations/local.ts'
import { project } from '../foundation/site-copy.ts'
import { signingKey } from './clerk-stub.ts'

export function startDatabase() {
  const key = signingKey()
  const db = new LocalDatabase({ name: 'signed-in', port: 55321, key: key.jwk })
  for (const file of readdirSync(join(project, FOLDER)))
    db.write({ [file]: readFileSync(join(project, FOLDER, file), 'utf8') })
  try {
    db.start()
    return { db, key, publishableKey: db.publishableKey() }
  } catch (error) {
    db.stop()
    throw error
  }
}
