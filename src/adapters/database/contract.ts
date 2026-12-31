import type { Role, Session } from '../auth/contract.ts'

export interface Profile {
  userId: string
  role: Role
  createdAt: Date
}

/** The person asking may not do this. The database decides, not the page. */
export class NotAllowed extends Error {
  override name = 'NotAllowed'
}

/**
 * The database in the site's own words. Every call is made as the person in `session`, and the
 * database itself enforces what they may do. Any call throws `Unavailable` when it cannot answer.
 */
export interface DatabaseAdapter {
  readonly provider: string
  /** What the owner runs in the database, once, to make this person the first super admin. */
  firstSuperAdmin?: (userId: string) => string
  /** This person's own profile. Makes one, as a member, the first time. */
  getProfile: (session: Session) => Promise<Profile>
  /** Everyone, oldest first. For admins. */
  listProfiles: (session: Session) => Promise<Profile[]>
  /** For super admins. Refuses to leave the site without one. */
  setRole: (session: Session, userId: string, role: Role) => Promise<void>
  /** For super admins. Refuses to leave the site without one. */
  removeProfile: (session: Session, userId: string) => Promise<void>
}
