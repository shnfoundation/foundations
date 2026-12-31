import { clerkClient, clerkMiddleware } from '@clerk/astro/server'
import { clerkAuth } from './adapter.ts'

export default clerkAuth(clerkMiddleware(), context => clerkClient(context).users)
