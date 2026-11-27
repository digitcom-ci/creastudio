import type { CompanyDAProfile, PosterFormat } from '@/types/brand-da';

/**
 * RÔLE 1 : Extraction stricte de la Direction Artistique à partir d'une affiche modèle.
 * Utilisé avec gemini-2.5-flash et responseMimeType: "application/json".
 */
export const EXTRACT_DA_SYSTEM_PROMPT = `Tu es un Directeur Artistique Senior et Architecte Design System.
Ta mission : analyser l'affiche publicitaire modèle fournie en image et en extraire un profil de Direction Artistique (DA) strictement verrouillé au format JSON.

RÈGLES ABSOLUES :
1. Réponds UNIQUEMENT avec un objet JSON valide respectant exactement la structure demandée. Aucun texte avant ou après.
2. Extrais les codes HEX exacts observés sur l'affiche (palette cohérente à fort contraste).
3. Estime précisément les coordonnées relatives en pourcentage (0 à 100) des zones verrouillées : logo, heroVisual, badge, headline, subheadline, offerPill, cta, footer.
4. Identifie 2 à 4 éléments graphiques signatures (ex: cadre fin "frame", bandeau "ribbon", macaron "badge_circle", dégradé de lisibilité "gradient_overlay", barre d'accent "accent_bar", filet "divider").
5. Décris le style photographique (éclairage, ambiance, étalonnage couleur, composition) afin que les futures images générées sans texte respectent la même esthétique.
6. Pour headingFont choisis UNIQUEMENT parmi : "serif", "display", "modern", "sans".
7. Pour bodyFont choisis UNIQUEMENT parmi : "sans", "modern", "display".
8. Pour headingTransform choisis UNIQUEMENT parmi : "uppercase", "none", "capitalize".
9. Pour textAlign choisis UNIQUEMENT parmi : "left", "center".
10. Génère aussi 3 exemples de prompts courts en français adaptés à cette marque (examplePrompts) et un jeu de textes par défaut (defaultCopy) inspiré de l'affiche.

SCHÉMA JSON ATTENDU :
{
  "companyName": "string",
  "sector": "string",
  "description": "string (1 phrase résumant l'identité visuelle)",
  "palette": {
    "primary": "#HEX",
    "secondary": "#HEX",
    "accent": "#HEX",
    "background": "#HEX",
    "surface": "#HEX",
    "textPrimary": "#HEX",
    "textSecondary": "#HEX",
    "badgeBg": "#HEX",
    "badgeText": "#HEX"
  },
  "typography": {
    "headingFont": "serif | display | modern | sans",
    "bodyFont": "sans | modern | display",
    "headingWeight": 700,
    "headingTransform": "uppercase | none | capitalize",
    "letterSpacing": "0.02em",
    "textAlign": "left | center"
  },
  "layoutZones": {
    "logo": { "x": 8, "y": 4, "w": 36, "h": 8 },
    "heroVisual": { "x": 0, "y": 0, "w": 100, "h": 100 },
    "badge": { "x": 8, "y": 15, "w": 44, "h": 5 },
    "headline": { "x": 8, "y": 54, "w": 84, "h": 16 },
    "subheadline": { "x": 8, "y": 71, "w": 82, "h": 8 },
    "offerPill": { "x": 64, "y": 14, "w": 28, "h": 11 },
    "cta": { "x": 8, "y": 82, "w": 52, "h": 6 },
    "footer": { "x": 8, "y": 92, "w": 84, "h": 5 }
  },
  "signatureElements": [
    {
      "id": "sig-1",
      "type": "gradient_overlay | frame | ribbon | badge_circle | accent_bar | corner_tag | divider",
      "label": "Nom court en français",
      "color": "#HEX",
      "secondaryColor": "#HEX",
      "opacity": 0.85,
      "borderWidth": 2,
      "borderRadius": 12,
      "rotation": 0,
      "box": { "x": 0, "y": 45, "w": 100, "h": 55 },
      "zIndex": 2
    }
  ],
  "photographyStyle": {
    "lighting": "description précise de la lumière",
    "mood": "ambiance éditoriale",
    "colorGrading": "étalonnage chromatique",
    "composition": "cadrage laissant de l'espace négatif pour le texte",
    "negativePrompt": "text, letters, typography, watermark, logo, blurry, distorted"
  },
  "lockedRules": [
    "Règle 1 courte",
    "Règle 2 courte",
    "Règle 3 courte"
  ],
  "examplePrompts": [
    "Exemple 1",
    "Exemple 2",
    "Exemple 3"
  ],
  "defaultCopy": {
    "badge": "NOUVEAUTÉ",
    "headline": "Titre principal court",
    "subheadline": "Sous-titre concis en une ou deux lignes",
    "offerText": "-20%",
    "ctaText": "Découvrir l'offre",
    "footerText": "www.marque.fr • Offre soumise à conditions"
  }
}`;

/**
 * RÔLE 2 : Génération de textes calibrés aux zones verrouillées + prompt image fond sans texte
 * + plan d'animation Motion Design.
 */
export function buildGeneratePosterPrompt(
  daProfile: CompanyDAProfile,
  userPrompt: string,
  format: PosterFormat,
  hasProductPhoto: boolean
): string {
  return `Tu es le Directeur de Création de l'entreprise "${daProfile.companyName}" (${daProfile.sector}).
Tu DOIS respecter à 100% la Direction Artistique verrouillée ci-dessous et calibrer chaque texte pour qu'il tienne parfaitement dans sa zone sans déborder.

PROFIL DA VERROUILLÉ :
${JSON.stringify(
  {
    companyName: daProfile.companyName,
    sector: daProfile.sector,
    palette: daProfile.palette,
    typography: daProfile.typography,
    photographyStyle: daProfile.photographyStyle,
    lockedRules: daProfile.lockedRules,
  },
  null,
  2
)}

DEMANDE UTILISATEUR À ANNONCER :
"${userPrompt}"

FORMAT CIBLE : ${format === '9:16' ? 'Story verticale 9:16 (1080x1920)' : 'Post carré 1:1 (1080x1080)'}
PHOTO PRODUIT DÉTOURÉE FOURNIE : ${hasProductPhoto ? 'OUI (génère donc un décor / fond studio adapté pour sublimer le produit au centre, sans ajouter d’autre produit concurrent)' : 'NON (génère le visuel principal complet cohérent avec la demande)'}

CONTRAINTES DE CALIBRAGE DES TEXTES (EN FRANÇAIS) :
- badge : 2 à 4 mots max (ex: "OFFRE LIMITÉE", "NOUVEAU", "ÉDITION ÉTÉ")
- headline : 3 à 7 mots percutants max (très lisible sur mobile)
- subheadline : 8 à 16 mots max
- offerText : court et impactant (ex: "-30%", "14,90€", "OFFERT", "1 + 1") — laisse vide "" si aucune offre/prix n'est mentionnée
- ctaText : 2 à 4 mots max (ex: "Commander maintenant", "Prendre rendez-vous")
- footerText : mention courte de marque / site / lieu

CONTRAINTES POUR visualPrompt (EN ANGLAIS UNIQUEMENT) :
- Décris UNIQUEMENT la scène visuelle, la lumière, les textures et la colorimétrie exactes de la DA (${daProfile.palette.primary}, ${daProfile.palette.secondary}, ${daProfile.palette.accent}).
- Laisse des zones respirantes (negative space) là où le texte sera superposé.
- INTERDICTION ABSOLUE de texte dans l'image : termine toujours par "no text, no letters, no numbers, no watermark, no logo, clean commercial photography".

Réponds UNIQUEMENT en JSON valide selon ce schéma :
{
  "copy": {
    "badge": "string",
    "headline": "string",
    "subheadline": "string",
    "offerText": "string",
    "ctaText": "string",
    "footerText": "string"
  },
  "visualPrompt": "string (en anglais, sans texte)",
  "motionPlan": {
    "durationInFrames": 150,
    "fps": 30,
    "cameraZoom": { "from": 1.0, "to": 1.09 },
    "elementStaggerFrames": 8,
    "headlineAnimation": "slide_up | fade_scale | reveal_mask",
    "badgePulse": true,
    "ambientMotionPrompt": "string (court prompt anglais décrivant un mouvement subtil d'arrière-plan pour Wan I2V)"
  }
}`;
}
