import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export const supabase = (() => {
  // We'll fetch environment variables from the global window object,
  // or from a fallback if running locally
  const SUPABASE_URL = window?.env?.SUPABASE_URL || ''
  const SUPABASE_ANON_KEY = window?.env?.SUPABASE_ANON_KEY || ''

  // Initialize the client:
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
})() 