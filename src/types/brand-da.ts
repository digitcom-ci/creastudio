/**
 * Types centraux de BrandDA Studio
 * Modélisent strictement une Direction Artistique verrouillée, ses zones,
 * ses éléments graphiques signatures et le plan d'animation Motion.
 */

export type PosterFormat = '9:16' | '1:1';

/**
 * Boîte de positionnement relatif en pourcentage (0 à 100)
 * afin de garantir une fidélité de mise en page multi-résolution.
 */
export interface RelativeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Élément graphique signature d'une DA (cadre, bandeau, macaron, dégradé, etc.)
 */
export interface SignatureElement {
  id: string;
  type:
    | 'frame'
    | 'ribbon'
    | 'badge_circle'
    | 'gradient_overlay'
    | 'accent_bar'
    | 'corner_tag'
    | 'divider';
  label: string;
  color: string;
  secondaryColor?: string;
  opacity?: number;
  borderWidth?: number;
  borderRadius?: number;
  rotation?: number;
  box: RelativeBox;
  zIndex?: number;
}

/**
 * Zones verrouillées de la grille de l'affiche.
 * Chaque zone est exprimée en coordonnées relatives (x%, y%, w%, h%).
 */
export interface LayoutZones {
  logo: RelativeBox;
  heroVisual: RelativeBox;
  badge: RelativeBox;
  headline: RelativeBox;
  subheadline: RelativeBox;
  offerPill: RelativeBox;
  cta: RelativeBox;
  footer: RelativeBox;
}

/**
 * Palette chromatique exacte (codes HEX verrouillés).
 */
export interface DAPalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  badgeBg: string;
  badgeText: string;
}

/**
 * Système typographique verrouillé de l'entreprise.
 */
export interface DATypography {
  headingFont: 'serif' | 'display' | 'modern' | 'sans';
  bodyFont: 'sans' | 'modern' | 'display';
  headingWeight: 600 | 700 | 800 | 900;
  headingTransform: 'uppercase' | 'none' | 'capitalize';
  letterSpacing: string;
  textAlign: 'left' | 'center';
}

/**
 * Style photographique et directives visuelles pour la génération d'image IA.
 */
export interface DAPhotographyStyle {
  lighting: string;
  mood: string;
  colorGrading: string;
  composition: string;
  negativePrompt: string;
}

/**
 * Profil complet de Direction Artistique d'une entreprise (stocké en JSONB).
 */
export interface CompanyDAProfile {
  id: string;
  companyName: string;
  sector: string;
  description: string;
  referencePosterUrl: string;
  logoUrl: string;
  palette: DAPalette;
  typography: DATypography;
  layoutZones: LayoutZones;
  signatureElements: SignatureElement[];
  photographyStyle: DAPhotographyStyle;
  lockedRules: string[];
  examplePrompts: string[];
  defaultCopy: PosterCopyContent;
  createdAt?: string;
}

/**
 * Contenu textuel calibré pour les zones verrouillées de l'affiche.
 */
export interface PosterCopyContent {
  badge: string;
  headline: string;
  subheadline: string;
  offerText: string;
  ctaText: string;
  footerText: string;
}

/**
 * Plan d'animation Remotion (30 FPS) fidèle au rythme de la marque.
 */
export interface MotionTimelinePlan {
  durationInFrames: number;
  fps: number;
  cameraZoom: {
    from: number;
    to: number;
  };
  elementStaggerFrames: number;
  headlineAnimation: 'slide_up' | 'fade_scale' | 'reveal_mask';
  badgePulse: boolean;
  ambientMotionPrompt: string;
}

/**
 * Résultat complet d'une génération d'affiche + Story Motion.
 */
export interface GeneratedPosterData {
  id: string;
  companyDaId: string;
  format: PosterFormat;
  prompt: string;
  copy: PosterCopyContent;
  visualUrl: string;
  visualPrompt: string;
  productCutoutUrl?: string | null;
  motionBgVideoUrl?: string | null;
  motionPlan: MotionTimelinePlan;
  demoMode: boolean;
  createdAt: string;
}

/**
 * Statut des intégrations API (renvoyé par /api/status).
 */
export interface IntegrationStatus {
  gemini: boolean;
  fal: boolean;
  supabase: boolean;
  demoMode: boolean;
}
