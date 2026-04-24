export function formatSupabaseTableError(message: string) {
  if (message.includes("Could not find the table 'public.")) {
    return 'Database setup is incomplete. Run the SQL from supabase.sql in your Supabase SQL editor, then refresh the schema cache and try again.'
  }

  return message
}
