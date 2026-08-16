import { createClient } from '@supabase/supabase-js';

// Project Public Anonymous Defaults (Fail-safe for production builds & live deployments)
const DEFAULT_SUPABASE_URL = 'https://zunohlizqdoebfevsavc.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1bm9obGl6cWRvZWJmZXZzYXZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY3NDE2MTgsImV4cCI6MjEwMjMxNzYxOH0.dLQadfOKpFVWGoL1L96IzWS_Vbi4F34b-5tvOHko44o';

// Helper to decode JWT payload safely in browser
function getProjectRefFromJwt(jwt) {
  try {
    if (!jwt || typeof jwt !== 'string') return null;
    const parts = jwt.split('.');
    if (parts.length < 2) return null;
    const payload = JSON.parse(atob(parts[1]));
    return payload.ref || null;
  } catch (e) {
    return null;
  }
}

// Helper to normalize and heal Supabase URL
function resolveSupabaseUrl(rawUrl, rawKey) {
  let url = (rawUrl || '').trim();
  const key = (rawKey || '').trim();

  // If URL is explicitly provided and valid
  if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
    try {
      new URL(url);
      return url.replace(/\/+$/, '');
    } catch (e) {}
  }

  // If URL was provided as plain domain or project ref (e.g. "xyz.supabase.co" or "xyz")
  if (url && !url.startsWith('sb_') && !url.includes('YOUR_')) {
    const formatted = url.includes('.supabase.co') 
      ? `https://${url.replace(/^https?:\/\//, '')}` 
      : `https://${url}.supabase.co`;
    try {
      new URL(formatted);
      return formatted;
    } catch (e) {}
  }

  // Auto-heal: Extract project reference from anon key JWT
  const jwtRef = getProjectRefFromJwt(key);
  if (jwtRef) {
    return `https://${jwtRef}.supabase.co`;
  }

  return DEFAULT_SUPABASE_URL;
}

function initSupabase() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const rawKey = (envKey && !envKey.includes('YOUR_')) ? envKey : DEFAULT_SUPABASE_ANON_KEY;
  const resolvedUrl = resolveSupabaseUrl(envUrl, rawKey) || DEFAULT_SUPABASE_URL;

  try {
    const client = createClient(resolvedUrl, rawKey.trim(), {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    });
    return { client, isConfigured: true, url: resolvedUrl };
  } catch (e) {
    console.warn('Supabase initialization failed:', e.message);
    return { client: null, isConfigured: false };
  }
}

const { client, isConfigured } = initSupabase();

export const supabase = client;
export const isSupabaseConfigured = isConfigured;
