import { NextRequest, NextResponse } from 'next/server';
import { fal } from '@fal-ai/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/animate-bg
 * Appelle fal-ai/wan-i2v pour générer une boucle vidéo subtile de l'arrière-plan
 * sans altérer les textes qui sont animés séparément par Remotion.
 */
export async function POST(request: NextRequest) {
  try {
    const falKey = process.env.FAL_KEY?.trim();
    if (!falKey) {
      return NextResponse.json(
        { error: 'Clé FAL_KEY manquante sur le serveur.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const imageUrl = String(body.imageUrl || '').trim();
    const motionPrompt = String(
      body.motionPrompt ||
        'Subtle cinematic studio light shimmer, slow atmospheric depth motion, locked camera, no distortion'
    );
    const format = body.format === '1:1' ? '1:1' : '9:16';

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'URL de l’image source manquante.' },
        { status: 400 }
      );
    }

    fal.config({ credentials: falKey });

    const result = await fal.subscribe('fal-ai/wan-i2v', {
      input: {
        prompt: `${motionPrompt}, smooth seamless subtle motion, commercial lighting, no text`,
        image_url: imageUrl,
        aspect_ratio: format === '9:16' ? '9:16' : '1:1',
        num_frames: 81,
        frames_per_second: 16,
      },
    });

    const data = result.data as { video?: { url?: string } };
    if (!data?.video?.url) {
      return NextResponse.json(
        { error: 'Fal.ai Wan I2V n’a renvoyé aucune vidéo.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      videoUrl: data.video.url,
      message: 'Arrière-plan animé par Wan I2V intégré dans la Story Motion.',
    });
  } catch (error) {
    console.error('[animate-bg] Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l’animation vidéo IA (Wan I2V).' },
      { status: 500 }
    );
  }
}
