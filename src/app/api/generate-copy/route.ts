import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { buildGeneratePosterPrompt } from '@/lib/gemini/prompts';
import type { CompanyDAProfile, PosterFormat } from '@/types/brand-da';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/generate-copy
 * Appelle Google Gemini 2.5 Flash avec le profil DA verrouillé + prompt utilisateur
 * pour générer les textes calibrés, le prompt visuel anglais sans texte et le plan Motion.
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

    const body = await request.json();
    const daProfile = body.daProfile as CompanyDAProfile | undefined;
    const prompt = String(body.prompt || '').trim();
    const format: PosterFormat = body.format === '1:1' ? '1:1' : '9:16';
    const hasProductPhoto = Boolean(body.hasProductPhoto);

    if (!daProfile || !prompt) {
      return NextResponse.json(
        { error: 'Profil DA et prompt requis.' },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const fullPrompt = buildGeneratePosterPrompt(
      daProfile,
      prompt,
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
    });
  } catch (error) {
    console.error('[generate-copy] Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération des textes calibrés.' },
      { status: 500 }
    );
  }
}
