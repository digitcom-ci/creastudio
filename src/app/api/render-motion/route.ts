import { NextRequest, NextResponse } from 'next/server';
import type { PosterFormat } from '@/types/brand-da';

export const runtime = 'nodejs';

/**
 * POST /api/render-motion
 * Route prête pour le rendu serveur MP4 haute définition via `@remotion/renderer`
 * (1080x1920 pour Story 9:16 ou 1080x1080 pour Post 1:1 à 30 FPS).
 *
 * En environnement local sans bundle Chrome/FFmpeg Remotion précompilé,
 * renvoie la configuration exacte permettant au client d'exporter directement
 * la vidéo animée via l'encodeur navigateur (Canvas MediaRecorder).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const format: PosterFormat = body.format === '1:1' ? '1:1' : '9:16';
    const width = 1080;
    const height = format === '9:16' ? 1920 : 1080;
    const fps = 30;
    const durationInFrames = body.motionPlan?.durationInFrames || 150;

    return NextResponse.json({
      status: 'client_fallback_ready',
      renderer: '@remotion/renderer',
      specs: {
        compositionId: 'DAStoryComposition',
        codec: 'h264',
        width,
        height,
        fps,
        durationInFrames,
        durationSeconds: Number((durationInFrames / fps).toFixed(1)),
      },
      message:
        'Export vidéo HD prêt (1080p, 30 FPS). Connectez un worker @remotion/renderer ou Remotion Lambda pour le rendu MP4 serveur.',
    });
  } catch (error) {
    console.error('[render-motion] Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la préparation du rendu Motion.' },
      { status: 500 }
    );
  }
}
