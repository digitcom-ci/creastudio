import { NextRequest, NextResponse } from 'next/server';
import { fal } from '@fal-ai/client';
import { generateJsonWithGemini } from '@/lib/gemini/client';
import { buildGeneratePosterPrompt } from '@/lib/gemini/prompts';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from '@/lib/supabase/server';
import type {
  CompanyDAProfile,
  GeneratedPosterData,
  MotionTimelinePlan,
  PosterCopyContent,
  PosterFormat,
} from '@/types/brand-da';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/generate
 * Pipeline production opérationnel :
 * - Étape A : Gemini 2.5 Flash génère les textes calibrés + prompt image sans texte + plan Motion.
 * - Étape B : Fal.ai détoure la photo produit (fal-ai/birefnet) si fournie, et génère
 *             le visuel central fidèle à la DA (fal-ai/flux/dev).
 * - Étape C : Sauvegarde dans Supabase (`generations`) et décrémente 1 crédit si utilisateur authentifié.
 */
export async function POST(request: NextRequest) {
  try {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const falKey = process.env.FAL_KEY?.trim();

    if (!geminiKey || !falKey) {
      return NextResponse.json(
        {
          error:
            'Configuration API incomplète : vérifiez GEMINI_API_KEY et FAL_KEY.',
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const daProfile = body.daProfile as CompanyDAProfile | undefined;
    const prompt = String(body.prompt || '').trim();
    const format: PosterFormat = body.format === '1:1' ? '1:1' : '9:16';
    const productImageDataUrl: string | null = body.productImageDataUrl || null;

    if (!daProfile) {
      return NextResponse.json(
        { error: 'Veuillez d’abord importer ou sélectionner une Direction Artistique.' },
        { status: 400 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { error: 'Veuillez décrire ce que vous souhaitez annoncer.' },
        { status: 400 }
      );
    }

    // -------------------------------------------------------------------------
    // ÉTAPE A : Textes calibrés + Prompt visuel sans texte (Gemini Flash)
    // -------------------------------------------------------------------------
    const systemPrompt = buildGeneratePosterPrompt(
      daProfile,
      prompt,
      format,
      Boolean(productImageDataUrl)
    );

    const { text: geminiText } = await generateJsonWithGemini(
      geminiKey,
      systemPrompt,
      0.4
    );

    const parsed = JSON.parse(geminiText);
    const copy: PosterCopyContent = parsed.copy || daProfile.defaultCopy;
    const visualPrompt: string =
      parsed.visualPrompt ||
      `${daProfile.photographyStyle.composition}, ${daProfile.photographyStyle.lighting}, ${daProfile.photographyStyle.colorGrading}, no text, no letters, no watermark`;
    const motionPlan: MotionTimelinePlan = parsed.motionPlan || {
      durationInFrames: 150,
      fps: 30,
      cameraZoom: { from: 1.0, to: 1.09 },
      elementStaggerFrames: 8,
      headlineAnimation: 'slide_up',
      badgePulse: true,
      ambientMotionPrompt: 'Subtle cinematic studio light shimmer',
    };

    // -------------------------------------------------------------------------
    // ÉTAPE B : Détourage produit (BiRefNet) & Génération visuel fond (FLUX)
    // -------------------------------------------------------------------------
    fal.config({ credentials: falKey });

    let productCutoutUrl: string | null = productImageDataUrl;
    if (productImageDataUrl) {
      const cutoutResult = await fal.subscribe('fal-ai/birefnet', {
        input: {
          image_url: productImageDataUrl,
          model: 'General Use (Light)',
          operating_resolution: '1024x1024',
          output_format: 'png',
        },
      });

      const cutoutData = cutoutResult.data as { image?: { url?: string } };
      if (cutoutData?.image?.url) {
        productCutoutUrl = cutoutData.image.url;
      }
    }

    const fluxResult = await fal.subscribe('fal-ai/flux/dev', {
      input: {
        prompt: `${visualPrompt}. Strictly no text, no letters, no numbers, no watermark, no logos.`,
        image_size: format === '9:16' ? 'portrait_16_9' : 'square_hd',
        num_inference_steps: 28,
        guidance_scale: 3.5,
        num_images: 1,
      },
    });

    const fluxData = fluxResult.data as { images?: Array<{ url?: string }> };
    const visualUrl = fluxData?.images?.[0]?.url;

    if (!visualUrl) {
      return NextResponse.json(
        { error: 'Fal.ai FLUX n’a renvoyé aucun visuel. Réessayez.' },
        { status: 502 }
      );
    }

    const generation: GeneratedPosterData = {
      id: `gen-${Date.now()}`,
      companyDaId: daProfile.id,
      format,
      prompt,
      copy,
      visualUrl,
      visualPrompt,
      productCutoutUrl,
      motionBgVideoUrl: null,
      motionPlan,
      demoMode: false,
      createdAt: new Date().toISOString(),
    };

    // -------------------------------------------------------------------------
    // ÉTAPE C : Persistance Supabase (`generations`)
    // -------------------------------------------------------------------------
    let creditsRemaining: number | null = null;
    const supabaseServer = createSupabaseServerClient();
    const supabaseAdmin = createSupabaseAdminClient();

    if (supabaseAdmin) {
      try {
        let userId: string | null = null;
        if (supabaseServer) {
          const {
            data: { user },
          } = await supabaseServer.auth.getUser();
          userId = user?.id ?? null;
        }

        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            daProfile.id
          );

        await supabaseAdmin.from('generations').insert({
          user_id: userId,
          company_da_id: isUuid ? daProfile.id : null,
          prompt,
          format,
          copy_json: copy,
          visual_prompt: visualPrompt,
          visual_url: visualUrl,
          product_cutout_url: productCutoutUrl,
          motion_plan_json: motionPlan,
        });

        if (userId) {
          const { data: remaining } = await supabaseAdmin.rpc(
            'decrement_user_credit',
            { p_user_id: userId }
          );
          if (typeof remaining === 'number') {
            creditsRemaining = remaining;
          }
        }
      } catch (err) {
        console.warn('[generate] Persistance Supabase:', err);
      }
    }

    return NextResponse.json({
      generation,
      creditsRemaining,
    });
  } catch (error) {
    console.error('[generate] Erreur:', error);
    const errObj = error as { status?: number; body?: { detail?: string }; message?: string };
    const detail = errObj?.body?.detail || errObj?.message || '';

    if (
      errObj?.status === 403 ||
      /exhausted balance|locked|billing/i.test(detail)
    ) {
      return NextResponse.json(
        {
          error:
            'Solde Fal.ai épuisé (403). Rechargez votre compte sur fal.ai/dashboard/billing pour générer les visuels FLUX & BiRefNet.',
        },
        { status: 402 }
      );
    }

    return NextResponse.json(
      {
        error: detail
          ? `Erreur de génération : ${detail.slice(0, 180)}`
          : 'Erreur lors de la génération de l’affiche. Vérifiez vos clés Gemini / Fal.ai.',
      },
      { status: 500 }
    );
  }
}
