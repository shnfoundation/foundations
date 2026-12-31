import { getSecret } from 'astro:env/server'
import { supabaseDatabase } from './adapter.ts'

export default supabaseDatabase(getSecret('SUPABASE_URL') ?? '', getSecret('SUPABASE_PUBLISHABLE_KEY') ?? '')
