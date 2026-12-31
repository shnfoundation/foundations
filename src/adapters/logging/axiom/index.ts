import { getSecret } from 'astro:env/server'
import { axiomLogging } from './adapter.ts'

export default axiomLogging({
  token: getSecret('AXIOM_TOKEN') ?? '',
  dataset: getSecret('AXIOM_DATASET') ?? '',
  url: getSecret('AXIOM_URL') || undefined,
})
