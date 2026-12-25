import { createClient } from '@supabase/supabase-js';

// Project Public Anonymous Defaults (Fail-safe for production builds & live deployments)
export const DEFAULT_SUPABASE_URL = 'https://zunohlizqdoebfevsavc.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1bm9obGl6cWRvZWJmZXZzYXZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY3NDE2MTgsImV4cCI6MjEwMjMxNzYxOH0.dLQadfOKpFVWGoL1L96IzWS_Vbi4F34b-5tvOHko44o';

// Ensure Node.js <= 20 test environments without global WebSocket do not crash @supabase/realtime-js
if (typeof globalThis !== 'undefined' && typeof globalThis.WebSocket === 'undefined') {
  globalThis.WebSocket = class MockWebSocket {
    constructor() { this.readyState = 3; }
    close() {}
    send() {}
    addEventListener() {}
    removeEventListener() {}
  };
}

// Helper to decode JWT payload safely in browser or node
export function getProjectRefFromJwt(jwt) {
  try {
    if (!jwt || typeof jwt !== 'string') return null;
    const parts = jwt.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('utf8');
    const payload = JSON.parse(jsonStr);
    return payload.ref || null;
  } catch (e) {
    return null;
  }
}

// Helper to normalize and heal Supabase URL against any user misconfiguration
export function resolveSupabaseUrl(rawUrl, rawKey) {
  let url = (rawUrl || '').trim();
  const key = (rawKey || '').trim();

  if (url.startsWith('eyJ')) {
    const jwtRef = getProjectRefFromJwt(url);
    if (jwtRef) return `https://${jwtRef}.supabase.co`;
  }

  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname.startsWith('eyj') || parsed.hostname.length > 50) {
        const jwtRef = getProjectRefFromJwt(url) || getProjectRefFromJwt(key);
        if (jwtRef) return `https://${jwtRef}.supabase.co`;
      }
      return `${parsed.protocol}//${parsed.host}`;
    } catch (e) {}
  }

  if (url.includes('.supabase.co')) {
    const cleanHost = url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!cleanHost.startsWith('eyj') && cleanHost.length < 50) {
      return `https://${cleanHost}`;
    }
  }

  if (/^[a-z0-9]{15,30}$/i.test(url)) {
    return `https://${url}.supabase.co`;
  }

  const jwtRef = getProjectRefFromJwt(key);
  if (jwtRef) {
    return `https://${jwtRef}.supabase.co`;
  }

  return DEFAULT_SUPABASE_URL;
}

function initSupabase() {
  const envUrl = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env.VITE_SUPABASE_URL : '';
  const envKey = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env.VITE_SUPABASE_ANON_KEY : '';

  const hasExplicitKey = Boolean(envKey && envKey.trim().startsWith('eyJ'));
  const hasExplicitUrl = Boolean(envUrl && envUrl.trim());
  const isUsingFallback = !hasExplicitKey || !hasExplicitUrl;

  const rawKey = hasExplicitKey ? envKey.trim() : DEFAULT_SUPABASE_ANON_KEY;
  const resolvedUrl = resolveSupabaseUrl(envUrl, rawKey);

  try {
    const client = createClient(resolvedUrl, rawKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    });
    return { client, isConfigured: true, url: resolvedUrl, isUsingFallback };
  } catch (e) {
    try {
      const fallbackClient = createClient(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_ANON_KEY);
      return { client: fallbackClient, isConfigured: true, url: DEFAULT_SUPABASE_URL, isUsingFallback: true };
    } catch (fallbackErr) {
      return { client: null, isConfigured: false, url: DEFAULT_SUPABASE_URL, isUsingFallback: true };
    }
  }
}

const { client, isConfigured, isUsingFallback } = initSupabase();

export const supabase = client;
export const isSupabaseConfigured = isConfigured;
export const isUsingFallbackSupabase = isUsingFallback;
