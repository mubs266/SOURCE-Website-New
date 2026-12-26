/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js'

// Use Vercel environment variables when present; fall back to the
// project's public Supabase URL and publishable key so production builds
// cannot silently enter preview mode when Vercel env vars are missing.
const url =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  'https://bphpdxbpokrazimcmqxd.supabase.co'

const key =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  'sb_publishable_ED7xLqaSeLkJ2m0yzpNlJQ_lDUNqLdd'

export const configured = Boolean(url && key)
export const supabase = configured ? createClient(url, key) : null
