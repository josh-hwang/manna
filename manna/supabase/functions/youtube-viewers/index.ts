// Supabase Edge Function (Deno). 배포: supabase secrets set YOUTUBE_API_KEY=... && supabase functions deploy youtube-viewers
import { createHandler } from './handler.ts'

Deno.serve(createHandler({ fetch, now: Date.now, apiKey: Deno.env.get('YOUTUBE_API_KEY') }))
