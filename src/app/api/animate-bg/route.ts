import { NextRequest, NextResponse } from 'next/server';
import { fal } from '@fal-ai/client';

export const runtime = 'nodejs';

/**
 * POST /api/animate-bg
 * Appelle fal-ai/wan-i2v pour générer une boucle vidéo subtile de l'arrière-plan
 * (mode Motion Cinéma) sans jamais altérer les textes qui sont rendus par Remotion.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const imageUrl = String(body.imageUrl || '');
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

    const falKey = process.env.FAL_KEY?.trim();

    // En Mode Démo (ou si l'image source est un SVG local), on active l'animation
    // caméra fluide Remotion sans bloquer l'utilisateur.
    if (!falKey || imageUrl.startsWith('data:image/svg+xml')) {
      return NextResponse.json({
        videoUrl: null,
        demoMode: true,
        message:
          'Animation Motion Cinéma simulée via le moteur caméra Remotion 30 FPS (ajoutez FAL_KEY pour l’animation vidéo IA Wan I2V).',
      });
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

    return NextResponse.json({
      videoUrl: data?.video?.url || null,
      demoMode: false,
      message: 'Arrière-plan animé par Wan I2V intégré dans la composition Remotion.',
    });
  } catch (error) {
    console.error('[animate-bg] Erreur:', error);
    return NextResponse.json({
      videoUrl: null,
      demoMode: true,
      message:
        'Animation IA temporairement indisponible — bascule sur le moteur caméra Remotion 30 FPS.',
    });
  }
}
