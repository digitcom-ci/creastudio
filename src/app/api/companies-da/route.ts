import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import type { CompanyDAProfile } from '@/types/brand-da';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/companies-da
 * Récupère toutes les Directions Artistiques enregistrées dans Supabase.
 */
export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json({ companies: [] });
    }

    const { data, error } = await supabase
      .from('companies_da')
      .select('id, company_name, sector, da_profile, reference_poster_url, logo_url, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[companies-da GET] Supabase:', error.message);
      return NextResponse.json({ companies: [], warning: error.message });
    }

    const companies: CompanyDAProfile[] = (data || []).map((row) => {
      const profile = (row.da_profile || {}) as CompanyDAProfile;
      return {
        ...profile,
        id: row.id,
        companyName: row.company_name || profile.companyName,
        sector: row.sector || profile.sector,
        referencePosterUrl: row.reference_poster_url || profile.referencePosterUrl,
        logoUrl: row.logo_url ?? profile.logoUrl ?? '',
        createdAt: row.created_at,
      };
    });

    return NextResponse.json({ companies });
  } catch (error) {
    console.error('[companies-da GET] Erreur:', error);
    return NextResponse.json({ companies: [] });
  }
}

/**
 * PATCH /api/companies-da
 * Met à jour le logo d'une entreprise (upload vers bucket `logos` si base64).
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    const logoDataUrl = String(body.logoDataUrl || '').trim();

    if (!id || !logoDataUrl) {
      return NextResponse.json(
        { error: 'ID de DA ou logo manquant.' },
        { status: 400 }
      );
    }

    let finalLogoUrl = logoDataUrl;
    const supabase = createSupabaseAdminClient();

    if (supabase && logoDataUrl.startsWith('data:')) {
      const [header, base64Data] = logoDataUrl.split(',');
      const match = header.match(/data:(.*?);base64/);
      const mimeType = match?.[1] || 'image/png';
      const ext = mimeType.includes('svg')
        ? 'svg'
        : mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';

      const buffer = Buffer.from(base64Data, 'base64');
      const path = `logos/${id}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('logos')
        .upload(path, buffer, { contentType: mimeType, upsert: true });

      if (!uploadError) {
        const { data: pub } = supabase.storage.from('logos').getPublicUrl(path);
        if (pub?.publicUrl) finalLogoUrl = pub.publicUrl;
      }
    }

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    if (supabase && isUuid) {
      const { data: existing } = await supabase
        .from('companies_da')
        .select('da_profile')
        .eq('id', id)
        .single();

      const updatedProfile = {
        ...((existing?.da_profile as Record<string, unknown>) || {}),
        logoUrl: finalLogoUrl,
      };

      await supabase
        .from('companies_da')
        .update({ logo_url: finalLogoUrl, da_profile: updatedProfile })
        .eq('id', id);
    }

    return NextResponse.json({ logoUrl: finalLogoUrl });
  } catch (error) {
    console.error('[companies-da PATCH] Erreur:', error);
    return NextResponse.json(
      { error: 'Impossible de mettre à jour le logo.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/companies-da?id=...
 * Supprime une Direction Artistique enregistrée.
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID manquant.' }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    if (supabase && isUuid) {
      await supabase.from('companies_da').delete().eq('id', id);
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('[companies-da DELETE] Erreur:', error);
    return NextResponse.json(
      { error: 'Impossible de supprimer cette DA.' },
      { status: 500 }
    );
  }
}
