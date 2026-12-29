import type { APIContext } from 'astro'
import { authContract } from '../../src/adapters/auth/contract.suite.ts'
import auth from '../../src/adapters/auth/none/index.ts'
import { databaseContract } from '../../src/adapters/database/contract.suite.ts'
import database from '../../src/adapters/database/none/index.ts'
import { emailContract } from '../../src/adapters/email/contract.suite.ts'
import email from '../../src/adapters/email/none/index.ts'
import { loggingContract } from '../../src/adapters/logging/contract.suite.ts'
import logging from '../../src/adapters/logging/none/index.ts'
import { memoryAuth, memoryDatabase, memoryEmail, memoryLogging } from './memory-adapters.ts'

// The empty versions, which is what a site with every switch off runs on.
authContract('none', () => ({ adapter: auth, signedOut: () => ({}) as APIContext }))
databaseContract('none', () => ({
  adapter: database,
  session: userId => ({ userId, getToken: () => Promise.resolve('token') }),
}))
loggingContract('none', () => ({ adapter: logging, sent: () => '' }))
emailContract('none', () => ({ adapter: email, sent: () => [] }))

// In-memory versions, which prove that the suites can be passed before a real provider exists.
authContract('memory', memoryAuth)
databaseContract('memory', memoryDatabase)
loggingContract('memory', memoryLogging)
emailContract('memory', memoryEmail)
