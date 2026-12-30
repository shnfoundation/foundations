import { getSecret } from 'astro:env/server'
import { resendEmail } from './adapter.ts'

export default resendEmail({ key: getSecret('RESEND_API_KEY') ?? '', from: getSecret('EMAIL_FROM') ?? '' })
