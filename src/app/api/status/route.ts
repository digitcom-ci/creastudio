import { NextResponse } from 'next/server';
import type { IntegrationStatus } from '@/types/brand-da';

/**
 * GET /api/status
 * Indique au front-end quelles API externes sont configurées afin d'afficher
 * le bandeau discret du Mode Démo si nécessaire.
 */
export async function GET() {
  const gemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const fal = Boolean(process.env.FAL_KEY?.trim());
  const supabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );

  const status: IntegrationStatus = {
    gemini,
    fal,
    supabase,
    demoMode: !gemini || !fal || !supabase,
  };

  return NextResponse.json(status);
}
