import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { fal } from '@fal-ai/client';
import { buildGeneratePosterPrompt } from '@/lib/gemini/prompts';
import {
  createDemoVisualSvg,
  generateDemoCopyFromPrompt,
} from '@/lib/demo-presets';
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

/**
 * POST /api/generate
 * Pipeline complet de génération d'affiche fidèle à la DA :
 * - Étape A : Gemini 2.5 Flash génère les textes calibrés + prompt image sans texte + plan Motion.
 * - Étape B : Fal.ai détoure la photo produit (fal-ai/birefnet) si fournie, et génère
 *             le visuel central dans l'ambiance de la DA (fal-ai/flux/dev).
 * - Étape C : Sauvegarde dans Supabase (`generations`) et décrémente 1 crédit (`user_credits`).
 *
 * Fallback automatique en Mode Démo si GEMINI_API_KEY, FAL_KEY ou Supabase sont absents.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const daProfile = body.daProfile as CompanyDAProfile | undefined;
    const prompt = String(body.prompt || '').trim();
    const format: PosterFormat = body.format === '1:1' ? '1:1' : '9:16';
    const productImageDataUrl: string | null = body.productImageDataUrl || null;

    if (!daProfile) {
      return NextResponse.json(
        { error: 'Veuillez sélectionner une Direction Artistique.' },
        { status: 400 }
      );
    }

    const effectivePrompt =
      prompt ||
      daProfile.examplePrompts[0] ||
      `Nouvelle campagne ${daProfile.companyName}`;

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const falKey = process.env.FAL_KEY?.trim();
    let demoMode = !geminiKey || !falKey;

    // -------------------------------------------------------------------------
    // ÉTAPE A : Textes calibrés + Prompt visuel sans texte (Gemini 2.5 Flash)
    // -------------------------------------------------------------------------
    let copy: PosterCopyContent;
    let visualPrompt: string;
    let motionPlan: MotionTimelinePlan;

    if (geminiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const systemPrompt = buildGeneratePosterPrompt(
          daProfile,
          effectivePrompt,
          format,
          Boolean(productImageDataUrl)
        );

        const geminiResp = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: systemPrompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.4,
          },
        });

        const parsed = JSON.parse(geminiResp.text || '{}');
        copy = parsed.copy || daProfile.defaultCopy;
        visualPrompt =
          parsed.visualPrompt ||
          `${daProfile.photographyStyle.composition}, ${daProfile.photographyStyle.lighting}, no text, no letters, no watermark`;
        motionPlan = parsed.motionPlan || {
          durationInFrames: 150,
          fps: 30,
          cameraZoom: { from: 1.0, to: 1.09 },
          elementStaggerFrames: 8,
          headlineAnimation: 'slide_up',
          badgePulse: true,
          ambientMotionPrompt: 'Subtle studio lighting parallax',
        };
      } catch (err) {
        console.warn('[generate] Fallback Gemini vers Mode Démo:', err);
        demoMode = true;
        const demo = generateDemoCopyFromPrompt(daProfile, effectivePrompt);
        copy = demo.copy;
        visualPrompt = demo.visualPrompt;
        motionPlan = demo.motionPlan;
      }
    } else {
      const demo = generateDemoCopyFromPrompt(daProfile, effectivePrompt);
      copy = demo.copy;
      visualPrompt = demo.visualPrompt;
      motionPlan = demo.motionPlan;
    }

    // -------------------------------------------------------------------------
    // ÉTAPE B : Détourage produit (BiRefNet) & Génération visuel fond (FLUX)
    // -------------------------------------------------------------------------
    let visualUrl = createDemoVisualSvg(daProfile, effectivePrompt, format);
    let productCutoutUrl: string | null = productImageDataUrl;

    if (falKey) {
      fal.config({ credentials: falKey });

      // B1. Détourage automatique si une photo produit brute est jointe
      if (productImageDataUrl) {
        try {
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
        } catch (err) {
          console.warn('[generate] Échec détourage BiRefNet, conservation image source:', err);
        }
      }

      // B2. Génération du décor / sujet central via fal-ai/flux/dev
      try {
        const fluxResult = await fal.subscribe('fal-ai/flux/dev', {
          input: {
            prompt: `${visualPrompt}. Strictly no text, no letters, no numbers, no watermark.`,
            image_size: format === '9:16' ? 'portrait_16_9' : 'square_hd',
            num_inference_steps: 28,
            guidance_scale: 3.5,
            num_images: 1,
          },
        });

        const fluxData = fluxResult.data as { images?: Array<{ url?: string }> };
        if (fluxData?.images?.[0]?.url) {
          visualUrl = fluxData.images[0].url;
        }
      } catch (err) {
        console.warn('[generate] Fallback FLUX vers visuel DA local:', err);
        demoMode = true;
      }
    }

    const generation: GeneratedPosterData = {
      id: `gen-${Date.now()}`,
      companyDaId: daProfile.id,
      format,
      prompt: effectivePrompt,
      copy,
      visualUrl,
      visualPrompt,
      productCutoutUrl,
      motionBgVideoUrl: null,
      motionPlan,
      demoMode,
      createdAt: new Date().toISOString(),
    };

    // -------------------------------------------------------------------------
    // ÉTAPE C : Persistance Supabase (`generations`) + décrémentation crédit
    // -------------------------------------------------------------------------
    let creditsRemaining: number | null = null;
    const supabaseServer = createSupabaseServerClient();
    const supabaseAdmin = createSupabaseAdminClient();

    if (supabaseServer && supabaseAdmin) {
      try {
        const {
          data: { user },
        } = await supabaseServer.auth.getUser();

        if (user) {
          const isUuid =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              daProfile.id
            );

          await supabaseAdmin.from('generations').insert({
            user_id: user.id,
            company_da_id: isUuid ? daProfile.id : null,
            prompt: effectivePrompt,
            format,
            copy_json: copy,
            visual_prompt: visualPrompt,
            visual_url: visualUrl,
            product_cutout_url: productCutoutUrl,
            motion_plan_json: motionPlan,
          });

          const { data: remaining } = await supabaseAdmin.rpc(
            'decrement_user_credit',
            { p_user_id: user.id }
          );

          if (typeof remaining === 'number') {
            creditsRemaining = remaining;
          }
        }
      } catch (err) {
        console.warn('[generate] Persistance Supabase ignorée:', err);
      }
    }

    return NextResponse.json({
      generation,
      creditsRemaining,
      demoMode,
    });
  } catch (error) {
    console.error('[generate] Erreur fatale:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération de l’affiche.' },
      { status: 500 }
    );
  }
}
