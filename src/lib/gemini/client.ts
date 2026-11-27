import { GoogleGenAI } from '@google/genai';

/**
 * Liste ordonnée des modèles Gemini Flash multimodaux utilisés par CREA Studio.
 * En cas de saturation temporaire (503) ou de dépréciation (404) sur un modèle,
 * le client bascule automatiquement sur le modèle suivant.
 */
const GEMINI_MODEL_CANDIDATES = [
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-2.5-flash-lite',
] as const;

type GenerateContentParams = Parameters<GoogleGenAI['models']['generateContent']>[0];

/**
 * Exécute un appel Gemini JSON structuré avec bascule automatique entre modèles
 * Flash disponibles pour garantir une haute disponibilité en production.
 */
export async function generateJsonWithGemini(
  apiKey: string,
  contents: GenerateContentParams['contents'],
  temperature = 0.25
): Promise<{ text: string; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey });
  let lastError: unknown = null;

  for (const model of GEMINI_MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          responseMimeType: 'application/json',
          temperature,
        },
      });

      const text = response.text?.trim();
      if (text) {
        return { text, modelUsed: model };
      }
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[gemini] Modèle ${model} indisponible (${msg.slice(0, 140)}), essai suivant...`);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Tous les modèles Gemini Flash sont temporairement indisponibles.');
}
