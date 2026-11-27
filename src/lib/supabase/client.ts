'use client';

import { createBrowserClient } from '@supabase/ssr';

/**
 * Vérifie si les variables publiques Supabase sont configurées côté client.
 */
export function isSupabaseClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * Crée un client Supabase côté navigateur (retourne null si non configuré,
 * permettant le basculement transparent en Mode Démo).
 */
export function createSupabaseBrowserClient() {
  if (!isSupabaseClientConfigured()) {
    return null;
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
