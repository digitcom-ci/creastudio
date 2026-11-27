import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { buildGeneratePosterPrompt } from '@/lib/gemini/prompts';
import { generateDemoCopyFromPrompt } from '@/lib/demo-presets';
import type { CompanyDAProfile, PosterFormat } from '@/types/brand-da';

export const runtime = 'nodejs';

/**
 * POST /api/generate-copy
 * Rôle 2 Gemini : Reçoit le profil DA verrouillé + le prompt utilisateur
 * et génère les textes calibrés + le prompt visuel anglais sans texte + le plan Motion.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const daProfile = body.daProfile as CompanyDAProfile | undefined;
    const prompt = String(body.prompt || '').trim();
    const format: PosterFormat = body.format === '1:1' ? '1:1' : '9:16';
    const hasProductPhoto = Boolean(body.hasProductPhoto);

    if (!daProfile) {
      return NextResponse.json(
        { error: 'Profil DA manquant.' },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (!geminiKey) {
      const demoResult = generateDemoCopyFromPrompt(daProfile, prompt);
      return NextResponse.json({ ...demoResult, demoMode: true });
    }

    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const fullPrompt = buildGeneratePosterPrompt(
      daProfile,
      prompt || daProfile.examplePrompts[0] || 'Nouvelle offre',
      format,
      hasProductPhoto
    );

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const parsed = JSON.parse(response.text || '{}');

    return NextResponse.json({
      copy: parsed.copy || daProfile.defaultCopy,
      visualPrompt:
        parsed.visualPrompt ||
        `${daProfile.photographyStyle.composition}, no text, no letters, no watermark`,
      motionPlan: parsed.motionPlan || {
        durationInFrames: 150,
        fps: 30,
        cameraZoom: { from: 1.0, to: 1.09 },
        elementStaggerFrames: 8,
        headlineAnimation: 'slide_up',
        badgePulse: true,
        ambientMotionPrompt: 'Subtle ambient lighting motion',
      },
      demoMode: false,
    });
  } catch (error) {
    console.error('[generate-copy] Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération des textes calibrés.' },
      { status: 500 }
    );
  }
}
