import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { EXTRACT_DA_SYSTEM_PROMPT } from '@/lib/gemini/prompts';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { DEMO_COMPANY_DAS } from '@/lib/demo-presets';
import type { CompanyDAProfile } from '@/types/brand-da';

export const runtime = 'nodejs';

/**
 * POST /api/extract-da
 * Reçoit une affiche modèle (FormData avec fichier `file` ou JSON base64),
 * l'upload vers Supabase Storage (si configuré), appelle Gemini 2.5 Flash Vision
 * pour extraire le profil JSON strict `CompanyDAProfile`, et sauvegarde dans `companies_da`.
 */
export async function POST(request: NextRequest) {
  try {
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

    // 1. Upload vers Supabase Storage (`reference-posters`) si configuré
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

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    let extractedProfile: CompanyDAProfile;
    let demoMode = false;

    // 2. Appel Google Gemini 2.5 Flash Vision (JSON strict)
    if (geminiKey) {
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
                } ${
                  customSector ? `Secteur indiqué : "${customSector}".` : ''
                }`,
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

      extractedProfile = {
        id: `da-${Date.now()}`,
        companyName:
          customCompanyName || parsed.companyName || formatNameFromFile(fileName),
        sector: customSector || parsed.sector || 'Entreprise',
        description:
          parsed.description ||
          'Direction Artistique extraite automatiquement depuis votre affiche modèle.',
        referencePosterUrl,
        logoUrl: DEMO_COMPANY_DAS[2].logoUrl,
        palette: parsed.palette || DEMO_COMPANY_DAS[2].palette,
        typography: parsed.typography || DEMO_COMPANY_DAS[2].typography,
        layoutZones: parsed.layoutZones || DEMO_COMPANY_DAS[2].layoutZones,
        signatureElements:
          Array.isArray(parsed.signatureElements) && parsed.signatureElements.length > 0
            ? parsed.signatureElements
            : DEMO_COMPANY_DAS[2].signatureElements,
        photographyStyle:
          parsed.photographyStyle || DEMO_COMPANY_DAS[2].photographyStyle,
        lockedRules:
          Array.isArray(parsed.lockedRules) && parsed.lockedRules.length > 0
            ? parsed.lockedRules
            : [
                'Palette chromatique HEX verrouillée depuis le modèle',
                'Zones typographiques et logo figés',
                'Style visuel cohérent sans texte parasite',
              ],
        examplePrompts:
          Array.isArray(parsed.examplePrompts) && parsed.examplePrompts.length > 0
            ? parsed.examplePrompts
            : DEMO_COMPANY_DAS[2].examplePrompts,
        defaultCopy: parsed.defaultCopy || DEMO_COMPANY_DAS[2].defaultCopy,
        createdAt: new Date().toISOString(),
      };
    } else {
      // Fallback intelligent Mode Démo (sans erreur 500)
      demoMode = true;
      const inferredName = customCompanyName || formatNameFromFile(fileName);
      const baseTemplate = DEMO_COMPANY_DAS[2];

      extractedProfile = {
        ...baseTemplate,
        id: `da-custom-${Date.now()}`,
        companyName: inferredName,
        sector: customSector || 'Marque importée (Démo)',
        description: `DA extraite localement depuis "${fileName}" — zones, contrastes et hiérarchie verrouillés.`,
        referencePosterUrl,
        palette: {
          primary: '#1E293B',
          secondary: '#334155',
          accent: '#2563EB',
          background: '#0F172A',
          surface: '#FFFFFF',
          textPrimary: '#FFFFFF',
          textSecondary: '#E2E8F0',
          badgeBg: '#2563EB',
          badgeText: '#FFFFFF',
        },
        lockedRules: [
          `Grille et marges verrouillées d'après ${fileName}`,
          'Contraste garanti par voile dégradé automatique',
          'Logo et badge promo fixés en tête d’affiche',
        ],
        defaultCopy: {
          badge: 'CAMPAGNE OFFICIELLE',
          headline: `Nouvelle offre ${inferredName}`,
          subheadline:
            'Déclinée automatiquement dans le respect strict de votre charte graphique.',
          offerText: '-20%',
          ctaText: 'En savoir plus',
          footerText: `${inferredName.toUpperCase()} • DIRECTION ARTISTIQUE VERROUILLÉE`,
        },
        createdAt: new Date().toISOString(),
      };
    }

    // 3. Sauvegarde dans Supabase `companies_da` si configuré
    if (supabaseAdmin) {
      const { data: inserted } = await supabaseAdmin
        .from('companies_da')
        .insert({
          company_name: extractedProfile.companyName,
          sector: extractedProfile.sector,
          da_profile: extractedProfile,
          reference_poster_url: extractedProfile.referencePosterUrl,
          logo_url: extractedProfile.logoUrl,
        })
        .select('id')
        .single();

      if (inserted?.id) {
        extractedProfile.id = inserted.id;
      }
    }

    return NextResponse.json({
      profile: extractedProfile,
      demoMode,
    });
  } catch (error) {
    console.error('[extract-da] Erreur:', error);
    return NextResponse.json(
      {
        error:
          'Impossible d’extraire la Direction Artistique. Vérifiez le format de l’image.',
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
