import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function initSupabase() {
  if (!rawUrl || !rawKey || rawUrl.includes('YOUR_') || rawKey.includes('YOUR_')) {
    return { client: null, isConfigured: false };
  }

  try {
    const parsed = new URL(rawUrl);
    if (!parsed.protocol.startsWith('http')) {
      return { client: null, isConfigured: false };
    }
    const client = createClient(rawUrl, rawKey);
    return { client, isConfigured: true };
  } catch (e) {
    console.warn('Supabase URL initialization fallback:', e.message);
    return { client: null, isConfigured: false };
  }
}

const { client, isConfigured } = initSupabase();

export const supabase = client;
export const isSupabaseConfigured = isConfigured;
