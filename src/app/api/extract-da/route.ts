import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { EXTRACT_DA_SYSTEM_PROMPT } from '@/lib/gemini/prompts';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import type { CompanyDAProfile } from '@/types/brand-da';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/extract-da
 * Version production opérationnelle :
 * 1. Upload l'affiche modèle vers Supabase Storage (`reference-posters`)
 * 2. Analyse l'image via Google Gemini 2.5 Flash Vision (JSON strict)
 * 3. Sauvegarde la DA verrouillée dans Supabase (`companies_da`)
 */
export async function POST(request: NextRequest) {
  try {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      return NextResponse.json(
        { error: 'Clé GEMINI_API_KEY manquante sur le serveur.' },
        { status: 500 }
      );
    }

    let imageBuffer: Buffer | null = null;
    let mimeType = 'image/png';
    let fileName = 'affiche-modele.png';
    let customCompanyName = '';
    let customSector = '';

    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      customCompanyName = String(formData.get('companyName') || '').trim();
      customSector = String(formData.get('sector') || '').trim();

      if (!file) {
        return NextResponse.json(
          { error: 'Aucune image modèle fournie.' },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      imageBuffer = Buffer.from(arrayBuffer);
      mimeType = file.type || 'image/png';
      fileName = file.name || 'affiche-modele.png';
    } else {
      const body = await request.json();
      const dataUrl: string | undefined = body.imageDataUrl;
      customCompanyName = String(body.companyName || '').trim();
      customSector = String(body.sector || '').trim();

      if (!dataUrl || !dataUrl.includes(',')) {
        return NextResponse.json(
          { error: 'Image base64 invalide.' },
          { status: 400 }
        );
      }

      const [header, base64Data] = dataUrl.split(',');
      const match = header.match(/data:(.*?);base64/);
      mimeType = match?.[1] || 'image/png';
      imageBuffer = Buffer.from(base64Data, 'base64');
      fileName = body.fileName || 'affiche-modele.png';
    }

    const base64Image = imageBuffer.toString('base64');
    let referencePosterUrl = `data:${mimeType};base64,${base64Image}`;

    // 1. Upload vers Supabase Storage (`reference-posters`)
    const supabaseAdmin = createSupabaseAdminClient();
    if (supabaseAdmin) {
      const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
      const storagePath = `posters/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabaseAdmin.storage
        .from('reference-posters')
        .upload(storagePath, imageBuffer, {
          contentType: mimeType,
          upsert: false,
        });

      if (!uploadError) {
        const { data: publicUrlData } = supabaseAdmin.storage
          .from('reference-posters')
          .getPublicUrl(storagePath);
        if (publicUrlData?.publicUrl) {
          referencePosterUrl = publicUrlData.publicUrl;
        }
      }
    }

    // 2. Appel Google Gemini 2.5 Flash Vision (JSON strict)
    const ai = new GoogleGenAI({ apiKey: geminiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${EXTRACT_DA_SYSTEM_PROMPT}\n\n${
                customCompanyName
                  ? `Nom de l'entreprise indiqué par l'utilisateur : "${customCompanyName}".`
                  : ''
              } ${customSector ? `Secteur indiqué : "${customSector}".` : ''}`,
            },
            {
              inlineData: {
                mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const rawText = response.text || '{}';
    const parsed = JSON.parse(rawText);

    const extractedProfile: CompanyDAProfile = {
      id: `da-${Date.now()}`,
      companyName:
        customCompanyName || parsed.companyName || formatNameFromFile(fileName),
      sector: customSector || parsed.sector || 'Entreprise',
      description:
        parsed.description ||
        'Direction Artistique extraite automatiquement depuis votre affiche modèle.',
      referencePosterUrl,
      logoUrl: '',
      palette: parsed.palette || {
        primary: '#1E1916',
        secondary: '#3A322D',
        accent: '#EB7D3C',
        background: '#1E1916',
        surface: '#FFFFFF',
        textPrimary: '#FFFFFF',
        textSecondary: '#E5DDD5',
        badgeBg: '#EB7D3C',
        badgeText: '#FFFFFF',
      },
      typography: parsed.typography || {
        headingFont: 'display',
        bodyFont: 'sans',
        headingWeight: 800,
        headingTransform: 'none',
        letterSpacing: '-0.01em',
        textAlign: 'left',
      },
      layoutZones: parsed.layoutZones || {
        logo: { x: 8, y: 4, w: 42, h: 7 },
        heroVisual: { x: 0, y: 0, w: 100, h: 100 },
        badge: { x: 8, y: 13, w: 44, h: 4.5 },
        offerPill: { x: 70, y: 11, w: 22, h: 12 },
        headline: { x: 8, y: 56, w: 84, h: 15 },
        subheadline: { x: 8, y: 72, w: 82, h: 8 },
        cta: { x: 8, y: 82, w: 54, h: 6 },
        footer: { x: 8, y: 92, w: 84, h: 4.5 },
      },
      signatureElements:
        Array.isArray(parsed.signatureElements) && parsed.signatureElements.length > 0
          ? parsed.signatureElements
          : [
              {
                id: 'sig-grad-1',
                type: 'gradient_overlay',
                label: 'Voile lisibilité bas',
                color: parsed.palette?.background || '#1E1916',
                opacity: 0.9,
                box: { x: 0, y: 45, w: 100, h: 55 },
                zIndex: 2,
              },
            ],
      photographyStyle: parsed.photographyStyle || {
        lighting: 'Clean commercial studio lighting',
        mood: 'Modern professional brand aesthetic',
        colorGrading: 'Faithful to brand HEX palette',
        composition: 'Hero visual in upper area with clean negative space below for text',
        negativePrompt: 'text, letters, typography, watermark, logo',
      },
      lockedRules:
        Array.isArray(parsed.lockedRules) && parsed.lockedRules.length > 0
          ? parsed.lockedRules
          : [
              'Palette chromatique HEX verrouillée depuis le modèle',
              'Zones typographiques et logo figés',
              'Visuel généré sans texte parasite',
            ],
      examplePrompts:
        Array.isArray(parsed.examplePrompts) && parsed.examplePrompts.length > 0
          ? parsed.examplePrompts
          : [
              'Lancement de notre nouvelle offre phare cette semaine',
              'Promotion spéciale -20% valable jusqu’à dimanche',
              'Nouveau produit disponible dès maintenant',
            ],
      defaultCopy: parsed.defaultCopy || {
        badge: 'NOUVEAUTÉ',
        headline: 'Votre nouvelle annonce',
        subheadline: 'Déclinée dans le respect strict de votre Direction Artistique.',
        offerText: '',
        ctaText: 'Découvrir',
        footerText: `${(customCompanyName || parsed.companyName || 'VOTRE MARQUE').toUpperCase()}`,
      },
      createdAt: new Date().toISOString(),
    };

    // 3. Persistance dans Supabase (`companies_da`)
    if (supabaseAdmin) {
      const { data: inserted, error: insertError } = await supabaseAdmin
        .from('companies_da')
        .insert({
          company_name: extractedProfile.companyName,
          sector: extractedProfile.sector,
          da_profile: extractedProfile,
          reference_poster_url: extractedProfile.referencePosterUrl,
          logo_url: extractedProfile.logoUrl || null,
        })
        .select('id')
        .single();

      if (insertError) {
        console.warn('[extract-da] Insertion Supabase:', insertError.message);
      } else if (inserted?.id) {
        extractedProfile.id = inserted.id;
      }
    }

    return NextResponse.json({
      profile: extractedProfile,
    });
  } catch (error) {
    console.error('[extract-da] Erreur:', error);
    return NextResponse.json(
      {
        error:
          'Erreur lors de l’analyse Vision de l’affiche. Vérifiez votre image (PNG/JPG) et votre clé GEMINI_API_KEY.',
      },
      { status: 500 }
    );
  }
}

function formatNameFromFile(fileName: string): string {
  const base = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
  if (!base) return 'Ma Marque';
  return base.charAt(0).toUpperCase() + base.slice(1, 32);
}
