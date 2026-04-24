import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

function readEnvFile(filePath) {
  const values = {}
  const content = fs.readFileSync(filePath, 'utf8')

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const separator = trimmed.indexOf('=')
    if (separator === -1) continue
    const key = trimmed.slice(0, separator).trim()
    const value = trimmed.slice(separator + 1).trim()
    values[key] = value
  }

  return values
}

async function main() {
  const envPath = path.join(process.cwd(), '.env.local')
  const env = readEnvFile(envPath)
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
  const requiredTables = ['charities', 'scores', 'draws', 'entries', 'subscriptions', 'winner_claims', 'draw_settings']

  for (const table of requiredTables) {
    const result = await supabase.from(table).select('*', { head: true, count: 'exact' }).limit(1)

    if (result.error) {
      console.log(`${table}: MISSING_OR_UNAVAILABLE`)
      console.log(`  ${result.error.message}`)
    } else {
      console.log(`${table}: OK`)
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
