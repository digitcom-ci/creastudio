import type {
  CompanyDAProfile,
  MotionTimelinePlan,
  PosterCopyContent,
  PosterFormat,
} from '@/types/brand-da';

/**
 * Encode une chaîne SVG en Data URI sûre pour <img> et html-to-image (zéro CORS).
 */
function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Génère un logo vectoriel propre pour les 3 marques de démonstration.
 */
function createDemoLogoSvg(
  brandText: string,
  subText: string,
  textColor: string,
  accentColor: string
): string {
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 72" width="320" height="72">
      <rect x="2" y="14" width="44" height="44" rx="10" fill="${accentColor}" />
      <circle cx="24" cy="36" r="11" fill="none" stroke="${textColor}" stroke-width="3.5" />
      <circle cx="24" cy="36" r="4" fill="${textColor}" />
      <text x="60" y="38" font-family="Georgia, serif" font-weight="700" font-size="26" fill="${textColor}" letter-spacing="2">${brandText}</text>
      <text x="61" y="56" font-family="Arial, sans-serif" font-weight="600" font-size="11" fill="${accentColor}" letter-spacing="3">${subText}</text>
    </svg>
  `);
}

/**
 * Génère un visuel artistique vectoriel haute qualité (sans texte) respectant
 * exactement la palette chromatique et l'ambiance d'une DA (utilisé en Mode Démo).
 */
export function createDemoVisualSvg(
  da: CompanyDAProfile,
  seedText: string,
  format: PosterFormat = '9:16'
): string {
  const isSquare = format === '1:1';
  const width = 1080;
  const height = isSquare ? 1080 : 1920;
  const { primary, secondary, accent, background } = da.palette;

  // Variation géométrique légère basée sur le prompt pour montrer un visuel renouvelé
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) % 360;
  }
  const shiftX = (hash % 140) - 70;
  const shiftY = ((hash * 3) % 120) - 60;

  if (da.id === 'da-klaman') {
    // Ambiance cosmétique botanique & lumière dorée studio
    return svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
        <defs>
          <linearGradient id="bgK" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${background}" />
            <stop offset="55%" stop-color="${secondary}" stop-opacity="0.45" />
            <stop offset="100%" stop-color="${primary}" />
          </linearGradient>
          <radialGradient id="glowK" cx="52%" cy="38%" r="48%">
            <stop offset="0%" stop-color="#FFFDF7" stop-opacity="0.92" />
            <stop offset="50%" stop-color="${accent}" stop-opacity="0.28" />
            <stop offset="100%" stop-color="${primary}" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="bottleK" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#D9A760" />
            <stop offset="45%" stop-color="#9A6B2F" />
            <stop offset="100%" stop-color="#4A2E14" />
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bgK)" />
        <ellipse cx="${540 + shiftX * 0.5}" cy="${isSquare ? 420 : 680}" rx="460" ry="440" fill="url(#glowK)" />
        <!-- Arche éditoriale minimaliste -->
        <path d="M 220 ${isSquare ? 820 : 1260} L 220 ${isSquare ? 360 : 540} A 320 320 0 0 1 860 ${isSquare ? 360 : 540} L 860 ${isSquare ? 820 : 1260} Z" fill="${background}" fill-opacity="0.22" stroke="${accent}" stroke-opacity="0.45" stroke-width="2" />
        <!-- Feuillages botaniques stylisés -->
        <path d="M ${180 + shiftX * 0.3} ${isSquare ? 680 : 1040} Q 340 ${isSquare ? 420 : 680} 510 ${isSquare ? 490 : 790}" stroke="${primary}" stroke-width="3" fill="none" stroke-opacity="0.35" />
        <ellipse cx="${320 + shiftX * 0.3}" cy="${isSquare ? 470 : 740}" rx="85" ry="26" transform="rotate(-32 ${320 + shiftX * 0.3} ${isSquare ? 470 : 740})" fill="${primary}" fill-opacity="0.22" />
        <ellipse cx="${760 - shiftX * 0.2}" cy="${isSquare ? 430 : 690}" rx="95" ry="28" transform="rotate(28 ${760 - shiftX * 0.2} ${isSquare ? 430 : 690})" fill="${accent}" fill-opacity="0.25" />
        <!-- Piédestal travertin -->
        <ellipse cx="540" cy="${isSquare ? 675 : 1065}" rx="230" ry="44" fill="${primary}" fill-opacity="0.32" />
        <rect x="330" y="${isSquare ? 640 : 1020}" width="420" height="58" rx="24" fill="#F3ECE1" fill-opacity="0.92" />
        <!-- Flacon sérum ambré sans étiquette texte -->
        <rect x="${468 + shiftX * 0.15}" y="${isSquare ? 345 : 640}" width="144" height="305" rx="34" fill="url(#bottleK)" />
        <rect x="${494 + shiftX * 0.15}" y="${isSquare ? 368 : 668}" width="24" height="240" rx="12" fill="#FFFDF7" fill-opacity="0.24" />
        <rect x="${506 + shiftX * 0.15}" y="${isSquare ? 285 : 575}" width="68" height="65" rx="10" fill="#1E2923" />
        <rect x="${522 + shiftX * 0.15}" y="${isSquare ? 245 : 530}" width="36" height="44" rx="16" fill="${accent}" />
        <!-- Gouttelettes dorées -->
        <circle cx="${705 + shiftX * 0.2}" cy="${isSquare ? 380 + shiftY * 0.2 : 660 + shiftY * 0.2}" r="22" fill="${accent}" fill-opacity="0.65" />
        <circle cx="${375 - shiftX * 0.2}" cy="${isSquare ? 500 : 810}" r="14" fill="#FFFDF7" fill-opacity="0.7" />
      </svg>
    `);
  }

  if (da.id === 'da-mondopizza') {
    // Ambiance pizzeria artisanale dynamique et gourmande
    return svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
        <defs>
          <radialGradient id="bgM" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stop-color="#3B1D14" />
            <stop offset="60%" stop-color="#1C1917" />
            <stop offset="100%" stop-color="#0F0D0C" />
          </radialGradient>
          <radialGradient id="crustM" cx="45%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#F59E0B" />
            <stop offset="70%" stop-color="#D97706" />
            <stop offset="100%" stop-color="#92400E" />
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bgM)" />
        <!-- Halos chaleureux four au feu de bois -->
        <circle cx="${540 + shiftX * 0.4}" cy="${isSquare ? 430 : 720}" r="420" fill="${primary}" fill-opacity="0.22" />
        <circle cx="${540 + shiftX * 0.2}" cy="${isSquare ? 430 : 720}" r="310" fill="${accent}" fill-opacity="0.16" />
        <!-- Planche bois & pizza artisanale vue de dessus -->
        <circle cx="540" cy="${isSquare ? 450 : 760}" r="315" fill="#78350F" fill-opacity="0.55" />
        <circle cx="540" cy="${isSquare ? 445 : 750}" r="275" fill="url(#crustM)" />
        <circle cx="540" cy="${isSquare ? 445 : 750}" r="232" fill="${primary}" />
        <!-- Mozzarella fondante & basilic -->
        <circle cx="${455 + shiftX * 0.15}" cy="${isSquare ? 385 : 685}" r="46" fill="#FEF3C7" />
        <circle cx="${615 - shiftX * 0.15}" cy="${isSquare ? 415 : 715}" r="52" fill="#FFFBEB" />
        <circle cx="${515 + shiftX * 0.1}" cy="${isSquare ? 530 : 840}" r="48" fill="#FEF3C7" />
        <circle cx="${620 + shiftX * 0.1}" cy="${isSquare ? 520 : 830}" r="34" fill="#FFFBEB" />
        <circle cx="${445}" cy="${isSquare ? 495 : 805}" r="36" fill="#FEF3C7" />
        <!-- Rondelles pepperoni / tomates -->
        <circle cx="535" cy="${isSquare ? 445 : 750}" r="30" fill="#991B1B" />
        <circle cx="485" cy="${isSquare ? 355 : 655}" r="24" fill="#B91C1C" />
        <circle cx="645" cy="${isSquare ? 470 : 780}" r="26" fill="#991B1B" />
        <!-- Feuilles de basilic vert émeraude -->
        <ellipse cx="550" cy="${isSquare ? 425 : 730}" rx="28" ry="13" transform="rotate(-25 550 ${isSquare ? 425 : 730})" fill="#15803D" />
        <ellipse cx="475" cy="${isSquare ? 460 : 770}" rx="25" ry="12" transform="rotate(35 475 ${isSquare ? 460 : 770})" fill="#16A34A" />
        <ellipse cx="595" cy="${isSquare ? 500 : 810}" rx="26" ry="11" transform="rotate(-40 595 ${isSquare ? 500 : 810})" fill="#15803D" />
        <!-- Rayons dynamiques subtils -->
        <circle cx="540" cy="${isSquare ? 445 : 750}" r="345" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="14 18" stroke-opacity="0.35" />
      </svg>
    `);
  }

  // AFG Consulting & DA personnalisées : géométrie corporate lumineuse & architecture moderne
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
      <defs>
        <linearGradient id="bgC" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${background}" />
          <stop offset="65%" stop-color="${secondary}" />
          <stop offset="100%" stop-color="${primary}" />
        </linearGradient>
        <linearGradient id="glassC" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0.06" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgC)" />
      <!-- Grille architecturale subtile -->
      <g stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1.5">
        <line x1="180" y1="0" x2="180" y2="${height}" />
        <line x1="360" y1="0" x2="360" y2="${height}" />
        <line x1="540" y1="0" x2="540" y2="${height}" />
        <line x1="720" y1="0" x2="720" y2="${height}" />
        <line x1="900" y1="0" x2="900" y2="${height}" />
        <line x1="0" y1="${isSquare ? 270 : 480}" x2="${width}" y2="${isSquare ? 270 : 480}" />
        <line x1="0" y1="${isSquare ? 540 : 960}" x2="${width}" y2="${isSquare ? 540 : 960}" />
      </g>
      <!-- Formes architecturales & courbes de croissance -->
      <rect x="${560 + shiftX * 0.25}" y="${isSquare ? 140 : 280}" width="380" height="${isSquare ? 420 : 620}" rx="28" fill="url(#glassC)" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="2" />
      <circle cx="${760 + shiftX * 0.3}" cy="${isSquare ? 310 + shiftY * 0.2 : 520 + shiftY * 0.2}" r="220" fill="${accent}" fill-opacity="0.24" />
      <!-- Barres de croissance abstraites -->
      <rect x="625" y="${isSquare ? 370 : 630}" width="46" height="140" rx="10" fill="${accent}" fill-opacity="0.55" />
      <rect x="695" y="${isSquare ? 310 : 550}" width="46" height="200" rx="10" fill="${accent}" fill-opacity="0.75" />
      <rect x="765" y="${isSquare ? 245 : 460}" width="46" height="265" rx="10" fill="#FFFFFF" fill-opacity="0.88" />
      <rect x="835" y="${isSquare ? 195 : 390}" width="46" height="315" rx="10" fill="${accent}" />
      <path d="M 140 ${isSquare ? 620 : 980} Q 420 ${isSquare ? 480 : 780} 880 ${isSquare ? 220 : 410}" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="4" fill="none" />
    </svg>
  `);
}

/**
 * Génère une affiche modèle de référence réaliste (SVG complet avec logo,
 * titres, cadre et badge) pour la comparaison côte-à-côte "Affiche Modèle d'origine".
 */
function createReferencePosterSvg(
  brand: string,
  badge: string,
  headlineLine1: string,
  headlineLine2: string,
  sub: string,
  offer: string,
  cta: string,
  footer: string,
  bgTop: string,
  bgBottom: string,
  accent: string,
  textColor: string,
  badgeBg: string,
  badgeText: string,
  serifHeading: boolean
): string {
  const fontHeading = serifHeading ? 'Georgia, serif' : 'Arial, Helvetica, sans-serif';
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
      <defs>
        <linearGradient id="refBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bgTop}" />
          <stop offset="100%" stop-color="${bgBottom}" />
        </linearGradient>
        <linearGradient id="refGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${bgBottom}" stop-opacity="0" />
          <stop offset="55%" stop-color="${bgBottom}" stop-opacity="0.75" />
          <stop offset="100%" stop-color="${bgBottom}" stop-opacity="0.96" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#refBg)" />
      <circle cx="540" cy="700" r="360" fill="${accent}" fill-opacity="0.22" />
      <circle cx="540" cy="700" r="240" fill="#FFFFFF" fill-opacity="0.12" />
      <rect x="0" y="920" width="1080" height="1000" fill="url(#refGrad)" />
      <!-- Cadre signature -->
      <rect x="48" y="48" width="984" height="1824" rx="28" fill="none" stroke="${accent}" stroke-width="4" stroke-opacity="0.65" />
      <!-- Logo marque -->
      <text x="96" y="150" font-family="${fontHeading}" font-weight="700" font-size="44" fill="${textColor}" letter-spacing="4">${brand}</text>
      <!-- Badge -->
      <rect x="96" y="235" width="380" height="64" rx="32" fill="${badgeBg}" />
      <text x="286" y="278" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="26" fill="${badgeText}" letter-spacing="3">${badge}</text>
      <!-- Macaron offre -->
      <circle cx="885" cy="315" r="108" fill="${accent}" />
      <text x="885" y="330" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="48" fill="#FFFFFF">${offer}</text>
      <!-- Titres -->
      <text x="96" y="1210" font-family="${fontHeading}" font-weight="800" font-size="84" fill="${textColor}">${headlineLine1}</text>
      <text x="96" y="1310" font-family="${fontHeading}" font-weight="800" font-size="84" fill="${accent}">${headlineLine2}</text>
      <text x="96" y="1405" font-family="Arial, sans-serif" font-weight="400" font-size="36" fill="${textColor}" fill-opacity="0.88">${sub}</text>
      <!-- Bouton CTA -->
      <rect x="96" y="1520" width="520" height="100" rx="18" fill="${accent}" />
      <text x="356" y="1583" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" fill="#FFFFFF">${cta}</text>
      <!-- Pied de page -->
      <line x1="96" y1="1730" x2="984" y2="1730" stroke="${textColor}" stroke-opacity="0.25" stroke-width="2" />
      <text x="96" y="1795" font-family="Arial, sans-serif" font-weight="600" font-size="26" fill="${textColor}" fill-opacity="0.75">${footer}</text>
    </svg>
  `);
}

/**
 * 3 Directions Artistiques d'entreprises pré-chargées pour démonstration immédiate.
 */
export const DEMO_COMPANY_DAS: CompanyDAProfile[] = [
  {
    id: 'da-klaman',
    companyName: 'KLA·MAN Soin Capillaire',
    sector: 'Cosmétique & Beauté',
    description:
      'Esthétique éditoriale minimaliste : vert forêt profond, ivoire chaud, filet or brossé et typographie serif élégante.',
    referencePosterUrl: createReferencePosterSvg(
      'KLA·MAN',
      'RITUEL BOTANIQUE',
      'Éclat absolu',
      'au beurre de karité',
      'Sérum nourrissant bio pressé à froid — 99% origine naturelle.',
      '-20%',
      'Découvrir le rituel',
      'KLAMAN-PARIS.COM  •  LIVRAISON OFFERTE DÈS 45€',
      '#1A332B',
      '#11221C',
      '#C9974B',
      '#FBF8F1',
      '#FBF8F1',
      '#1A332B',
      true
    ),
    logoUrl: createDemoLogoSvg('KLA·MAN', 'SOIN CAPILLAIRE', '#FBF8F1', '#C9974B'),
    palette: {
      primary: '#1A332B',
      secondary: '#2D4F43',
      accent: '#C9974B',
      background: '#11221C',
      surface: '#FBF8F1',
      textPrimary: '#FBF8F1',
      textSecondary: '#E6DFD1',
      badgeBg: '#FBF8F1',
      badgeText: '#1A332B',
    },
    typography: {
      headingFont: 'serif',
      bodyFont: 'sans',
      headingWeight: 700,
      headingTransform: 'none',
      letterSpacing: '0.01em',
      textAlign: 'left',
    },
    layoutZones: {
      logo: { x: 8, y: 4, w: 46, h: 7 },
      heroVisual: { x: 0, y: 0, w: 100, h: 100 },
      badge: { x: 8, y: 13, w: 44, h: 4.5 },
      offerPill: { x: 70, y: 11, w: 22, h: 12 },
      headline: { x: 8, y: 56, w: 84, h: 15 },
      subheadline: { x: 8, y: 72, w: 82, h: 8 },
      cta: { x: 8, y: 82, w: 54, h: 6 },
      footer: { x: 8, y: 92, w: 84, h: 4.5 },
    },
    signatureElements: [
      {
        id: 'klaman-grad',
        type: 'gradient_overlay',
        label: 'Voile lisibilité émeraude',
        color: '#11221C',
        opacity: 0.92,
        box: { x: 0, y: 44, w: 100, h: 56 },
        zIndex: 2,
      },
      {
        id: 'klaman-frame',
        type: 'frame',
        label: 'Cadre doré signature',
        color: '#C9974B',
        opacity: 0.72,
        borderWidth: 2,
        borderRadius: 16,
        box: { x: 4, y: 2.8, w: 92, h: 94.4 },
        zIndex: 4,
      },
      {
        id: 'klaman-divider',
        type: 'divider',
        label: 'Filet pied de page',
        color: '#C9974B',
        opacity: 0.45,
        box: { x: 8, y: 90, w: 84, h: 0.3 },
        zIndex: 5,
      },
    ],
    photographyStyle: {
      lighting: 'Soft golden hour studio light with subtle botanical leaf shadows',
      mood: 'Luxury organic skincare editorial, calm and refined',
      colorGrading: 'Deep emerald greens, warm ivory highlights, brushed gold accents',
      composition: 'Centered product pedestal in upper half with clean dark negative space below for typography',
      negativePrompt: 'text, letters, typography, labels, watermark, cluttered background, neon colors',
    },
    lockedRules: [
      'Cadre fin or brossé (#C9974B) sur le pourtour intérieur',
      'Titres exclusivement en Serif ivoire (#FBF8F1)',
      'Voile dégradé vert forêt en partie basse pour 100% de lisibilité',
    ],
    examplePrompts: [
      'Lancement de notre nouveau masque réparateur à la kératine végétale, -25% cette semaine',
      'Coffret Fête des Mères : huile capillaire + brosse en bois offerte dès 55€',
      'Routine anti-chute automne : résultats visibles en 28 jours, diagnostic gratuit en salon',
    ],
    defaultCopy: {
      badge: 'NOUVEAUTÉ BIO',
      headline: 'Soin réparateur à la kératine végétale',
      subheadline: 'Nourrit intensément la fibre capillaire dès la première application.',
      offerText: '-25%',
      ctaText: 'Découvrir le soin',
      footerText: 'KLAMAN-PARIS.COM • LIVRAISON OFFERTE DÈS 45€',
    },
  },
  {
    id: 'da-mondopizza',
    companyName: 'MONDO PIZZA Express',
    sector: 'Restauration & Food',
    description:
      'Direction Artistique énergique : rouge tomate italien, noir charbon, macaron promo jaune soleil et typographie bold impactante.',
    referencePosterUrl: createReferencePosterSvg(
      'MONDO PIZZA',
      'FOUR AU FEU DE BOIS',
      '2 Pizzas géantes',
      'la 3ème offerte !',
      'Pâte maturée 72h & mozzarella fior di latte — livrée chaude en 25 min.',
      '19,90€',
      'Commander maintenant',
      'MONDOPPIZZA.FR  •  01 42 88 12 00  •  7J/7',
      '#291510',
      '#1C1917',
      '#DC2626',
      '#FFFBEB',
      '#F59E0B',
      '#1C1917',
      false
    ),
    logoUrl: createDemoLogoSvg('MONDO PIZZA', 'EXPRESS • 7J/7', '#FFFBEB', '#DC2626'),
    palette: {
      primary: '#DC2626',
      secondary: '#1C1917',
      accent: '#F59E0B',
      background: '#1C1917',
      surface: '#FFFBEB',
      textPrimary: '#FFFBEB',
      textSecondary: '#FDE68A',
      badgeBg: '#F59E0B',
      badgeText: '#1C1917',
    },
    typography: {
      headingFont: 'display',
      bodyFont: 'sans',
      headingWeight: 900,
      headingTransform: 'uppercase',
      letterSpacing: '-0.01em',
      textAlign: 'left',
    },
    layoutZones: {
      logo: { x: 7, y: 4, w: 50, h: 7 },
      heroVisual: { x: 0, y: 0, w: 100, h: 100 },
      badge: { x: 7, y: 13, w: 46, h: 4.5 },
      offerPill: { x: 68, y: 10, w: 25, h: 13 },
      headline: { x: 7, y: 55, w: 86, h: 16 },
      subheadline: { x: 7, y: 72, w: 84, h: 8 },
      cta: { x: 7, y: 82, w: 60, h: 6.2 },
      footer: { x: 7, y: 92, w: 86, h: 4.5 },
    },
    signatureElements: [
      {
        id: 'mondo-grad',
        type: 'gradient_overlay',
        label: 'Dégradé charbon gourmand',
        color: '#1C1917',
        opacity: 0.94,
        box: { x: 0, y: 42, w: 100, h: 58 },
        zIndex: 2,
      },
      {
        id: 'mondo-ribbon',
        type: 'accent_bar',
        label: 'Bandeau rouge italien latéral',
        color: '#DC2626',
        opacity: 1,
        box: { x: 0, y: 0, w: 2.2, h: 100 },
        zIndex: 5,
      },
      {
        id: 'mondo-bar',
        type: 'accent_bar',
        label: 'Soulignement jaune promo',
        color: '#F59E0B',
        opacity: 0.95,
        borderRadius: 6,
        box: { x: 7, y: 52.5, w: 18, h: 0.9 },
        zIndex: 5,
      },
    ],
    photographyStyle: {
      lighting: 'Warm appetizing overhead food photography with crispy highlights and wood-fired glow',
      mood: 'Authentic Italian pizzeria, energetic, mouth-watering',
      colorGrading: 'Rich tomato reds, golden melted cheese, dark slate background',
      composition: 'Top-down hero dish in upper half, dark table surface below for bold promotional copy',
      negativePrompt: 'text, menu text, watermark, logos, cold blue lighting, plastic look',
    },
    lockedRules: [
      'Bandeau vertical rouge tomate (#DC2626) à gauche',
      'Titres en MAJUSCULES Extra-Bold haute lisibilité',
      'Macaron offre circulaire jaune ambre (#F59E0B) en haut à droite',
    ],
    examplePrompts: [
      'Soirée Ligue des Champions : Menu Duo 2 pizzas + 2 boissons à 24,90€ livré en 25 min',
      'Nouvelle Pizza Truffe & Burrata crémeuse disponible tout le week-end',
      'Offre Midi Express : 1 pizza artisanale + tiramisu maison à 13,50€ du lundi au vendredi',
    ],
    defaultCopy: {
      badge: 'OFFRE SOIRÉE MATCH',
      headline: 'Menu Duo : 2 pizzas livrées chaudes',
      subheadline: 'Pâte maturée 72h, mozzarella fior di latte et 2 boissons incluses.',
      offerText: '24,90€',
      ctaText: 'Commander en 1 clic',
      footerText: 'MONDOPIZZA.FR • LIVRAISON EXPRESS EN 25 MIN • 7J/7',
    },
  },
  {
    id: 'da-afg',
    companyName: 'AFG Consulting',
    sector: 'Conseil B2B & Finance',
    description:
      'Identité corporate institutionnelle : bleu nuit profond, bleu roi électrique, géométrie rigoureuse et clarté typographique.',
    referencePosterUrl: createReferencePosterSvg(
      'AFG CONSULTING',
      'WEBINAIRE EXCLUSIF',
      'Accélérez votre',
      'croissance B2B',
      'Stratégie fiscale, IA opérationnelle et pilotage financier 2026.',
      'GRATUIT',
      'Réserver ma place',
      'AFG-CONSULTING.FR  •  PARIS LA DÉFENSE  •  SUR INSCRIPTION',
      '#0F172A',
      '#1E3A8A',
      '#2563EB',
      '#FFFFFF',
      '#2563EB',
      '#FFFFFF',
      false
    ),
    logoUrl: createDemoLogoSvg('AFG', 'CONSULTING', '#FFFFFF', '#2563EB'),
    palette: {
      primary: '#0F172A',
      secondary: '#1E293B',
      accent: '#2563EB',
      background: '#0F172A',
      surface: '#F8FAFC',
      textPrimary: '#FFFFFF',
      textSecondary: '#CBD5E1',
      badgeBg: '#2563EB',
      badgeText: '#FFFFFF',
    },
    typography: {
      headingFont: 'modern',
      bodyFont: 'sans',
      headingWeight: 800,
      headingTransform: 'none',
      letterSpacing: '-0.02em',
      textAlign: 'left',
    },
    layoutZones: {
      logo: { x: 8, y: 4.5, w: 46, h: 7 },
      heroVisual: { x: 0, y: 0, w: 100, h: 100 },
      badge: { x: 8, y: 14, w: 46, h: 4.5 },
      offerPill: { x: 69, y: 11, w: 23, h: 11 },
      headline: { x: 8, y: 55, w: 84, h: 15 },
      subheadline: { x: 8, y: 71, w: 82, h: 8 },
      cta: { x: 8, y: 82, w: 54, h: 6 },
      footer: { x: 8, y: 92, w: 84, h: 4.5 },
    },
    signatureElements: [
      {
        id: 'afg-grad',
        type: 'gradient_overlay',
        label: 'Voile bleu nuit institutionnel',
        color: '#0F172A',
        opacity: 0.9,
        box: { x: 0, y: 44, w: 100, h: 56 },
        zIndex: 2,
      },
      {
        id: 'afg-top-bar',
        type: 'accent_bar',
        label: 'Barre supérieure Bleu Roi',
        color: '#2563EB',
        opacity: 1,
        box: { x: 0, y: 0, w: 100, h: 1.2 },
        zIndex: 5,
      },
      {
        id: 'afg-frame',
        type: 'frame',
        label: 'Grille fine architecturale',
        color: '#60A5FA',
        opacity: 0.3,
        borderWidth: 1,
        borderRadius: 12,
        box: { x: 4.5, y: 3, w: 91, h: 94 },
        zIndex: 4,
      },
    ],
    photographyStyle: {
      lighting: 'Crisp modern architectural daylight with cool blue glass reflections',
      mood: 'Trustworthy executive B2B advisory, innovative and structured',
      colorGrading: 'Deep slate navy, royal blue highlights, clean white geometric lines',
      composition: 'Abstract modern business architecture in upper right, clean navy space for headline',
      negativePrompt: 'text, charts with letters, numbers, watermark, cheesy stock handshakes',
    },
    lockedRules: [
      'Barre supérieure horizontale Bleu Roi (#2563EB)',
      'Typographie géométrique DM Sans blanche sur bleu nuit (#0F172A)',
      'Alignement rigoureux à gauche sur grille 8%',
    ],
    examplePrompts: [
      'Webinaire dirigeants PME : Optimiser sa trésorerie et intégrer l’IA en 2026 — Jeudi 14h, inscription gratuite',
      'Audit financier & fiscal offert pour les startups en phase Série A',
      'AFG Consulting recrute 5 consultants seniors en transformation digitale à Paris',
    ],
    defaultCopy: {
      badge: 'WEBINAIRE DIRIGEANTS',
      headline: 'Optimisez votre trésorerie grâce à l’IA',
      subheadline: 'Session live de 45 min animée par nos associés — Jeudi 14h00.',
      offerText: 'GRATUIT',
      ctaText: 'Réserver ma place',
      footerText: 'AFG-CONSULTING.FR • PARIS LA DÉFENSE • PLACES LIMITÉES',
    },
  },
];

/**
 * Génère intelligemment des textes calibrés en Mode Démo à partir du prompt utilisateur.
 */
export function generateDemoCopyFromPrompt(
  da: CompanyDAProfile,
  userPrompt: string
): {
  copy: PosterCopyContent;
  visualPrompt: string;
  motionPlan: MotionTimelinePlan;
} {
  const cleanPrompt = userPrompt.trim();
  if (!cleanPrompt) {
    return {
      copy: { ...da.defaultCopy },
      visualPrompt: `${da.photographyStyle.composition}, ${da.photographyStyle.lighting}, ${da.photographyStyle.colorGrading}, no text, no letters, no watermark`,
      motionPlan: {
        durationInFrames: 150,
        fps: 30,
        cameraZoom: { from: 1.0, to: 1.08 },
        elementStaggerFrames: 8,
        headlineAnimation: 'slide_up',
        badgePulse: true,
        ambientMotionPrompt: 'Subtle cinematic studio light shimmer and gentle depth-of-field drift',
      },
    };
  }

  // Extraction heuristique d'un prix / pourcentage / gratuité
  const offerMatch = cleanPrompt.match(
    /(-\d+\s?%|\d+[,.]\d{2}\s?€|\d+\s?€|gratuit[e]?|offert[e]?|1\s?\+\s?1)/i
  );
  const detectedOffer = offerMatch ? offerMatch[0].toUpperCase() : da.defaultCopy.offerText;

  // Découpage intelligent pour titre et sous-titre calibrés
  const segments = cleanPrompt
    .split(/[:—–\-.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

  const rawHeadline = segments[0] || cleanPrompt;
  const words = rawHeadline.split(/\s+/);
  const headline =
    words.length > 7 ? `${words.slice(0, 7).join(' ')}` : rawHeadline;

  const subheadline =
    segments[1] && segments[1].length >= 8
      ? segments[1].slice(0, 92)
      : cleanPrompt.length > headline.length + 6
      ? cleanPrompt.slice(headline.length, headline.length + 95).replace(/^[:—–\-,\s]+/, '')
      : da.defaultCopy.subheadline;

  // Détection d'un badge adapté
  let badge = da.defaultCopy.badge;
  if (/webinaire|live|conférence/i.test(cleanPrompt)) badge = 'ÉVÉNEMENT LIVE';
  else if (/nouveau|nouvelle|lancement/i.test(cleanPrompt)) badge = 'NOUVEAUTÉ';
  else if (/promo|solde|-\d+%|offre/i.test(cleanPrompt)) badge = 'OFFRE LIMITÉE';
  else if (/recrute|poste|carrière/i.test(cleanPrompt)) badge = 'RECRUTEMENT';
  else if (/coffret|fête|noël|été/i.test(cleanPrompt)) badge = 'ÉDITION SPÉCIALE';

  return {
    copy: {
      badge,
      headline,
      subheadline: subheadline || da.defaultCopy.subheadline,
      offerText: detectedOffer,
      ctaText: da.defaultCopy.ctaText,
      footerText: da.defaultCopy.footerText,
    },
    visualPrompt: `Commercial visual for ${da.companyName} (${da.sector}) illustrating "${cleanPrompt}". ${da.photographyStyle.lighting}. ${da.photographyStyle.colorGrading}. ${da.photographyStyle.composition}. Strictly no text, no letters, no numbers, no watermark, no logo.`,
    motionPlan: {
      durationInFrames: 150,
      fps: 30,
      cameraZoom: { from: 1.0, to: 1.09 },
      elementStaggerFrames: 8,
      headlineAnimation: da.id === 'da-klaman' ? 'fade_scale' : 'slide_up',
      badgePulse: Boolean(detectedOffer),
      ambientMotionPrompt: `Subtle ambient light movement matching ${da.photographyStyle.mood}`,
    },
  };
}
