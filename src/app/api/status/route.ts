import { NextResponse } from 'next/server';
import type { IntegrationStatus } from '@/types/brand-da';

export const dynamic = 'force-dynamic';

/**
 * GET /api/status
 * Vérifie l'état opérationnel des intégrations API (Gemini, Fal.ai, Supabase).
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
    demoMode: false,
  };

  return NextResponse.json(status);
}
