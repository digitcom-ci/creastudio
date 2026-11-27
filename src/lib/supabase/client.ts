'use client';

import { createBrowserClient } from '@supabase/ssr';

/**
 * Normalise l'URL Supabase vers son origine (ex: supprime `/rest/v1/` si présent).
 */
export function normalizeSupabaseUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  }
}

/**
 * Vérifie si les variables publiques Supabase sont configurées côté client.
 */
export function isSupabaseClientConfigured(): boolean {
  return Boolean(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

/**
 * Crée un client Supabase côté navigateur.
 */
export function createSupabaseBrowserClient() {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  return createBrowserClient(url, anonKey);
}
