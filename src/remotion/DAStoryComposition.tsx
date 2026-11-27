'use client';

import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Video,
} from 'remotion';
import type {
  CompanyDAProfile,
  MotionTimelinePlan,
  PosterCopyContent,
  PosterFormat,
  RelativeBox,
  SignatureElement,
} from '@/types/brand-da';

export type DAStoryCompositionProps = {
  daProfile: CompanyDAProfile;
  copy: PosterCopyContent;
  visualUrl: string;
  productCutoutUrl?: string | null;
  motionBgVideoUrl?: string | null;
  motionPlan: MotionTimelinePlan;
  format: PosterFormat;
};

function resolveFont(font: 'serif' | 'display' | 'modern' | 'sans'): string {
  switch (font) {
    case 'serif':
      return 'Georgia, "Times New Roman", serif';
    case 'display':
      return '"Montserrat", "Arial Black", sans-serif';
    case 'modern':
      return '"DM Sans", "Inter", sans-serif';
    default:
      return '"Inter", system-ui, sans-serif';
  }
}

function boxStyle(box: RelativeBox): React.CSSProperties {
  return {
    position: 'absolute',
    left: `${box.x}%`,
    top: `${box.y}%`,
    width: `${box.w}%`,
    height: `${box.h}%`,
  };
}

/**
 * Composition Remotion 30 FPS animant strictement l'affiche verrouillée par la DA :
 * - Zoom caméra progressif sur le visuel (ou boucle vidéo IA Wan I2V)
 * - Entrée fluide des éléments graphiques signatures
 * - Apparition séquentielle des textes avec courbes spring
 * - Pulsation douce continue sur le macaron offre
 */
export const DAStoryComposition: React.FC<DAStoryCompositionProps> = ({
  daProfile,
  copy,
  visualUrl,
  productCutoutUrl,
  motionBgVideoUrl,
  motionPlan,
  format,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const isSquare = format === '1:1';
  const { palette, typography, layoutZones, signatureElements } = daProfile;
  const headingFont = resolveFont(typography.headingFont);
  const bodyFont = resolveFont(typography.bodyFont);
  const stagger = motionPlan.elementStaggerFrames || 8;

  // 1. Zoom caméra Ken Burns progressif sur toute la durée
  const bgScale = interpolate(
    frame,
    [0, durationInFrames],
    [motionPlan.cameraZoom.from ?? 1.0, motionPlan.cameraZoom.to ?? 1.09],
    { extrapolateRight: 'clamp' }
  );

  // 2. Courbes spring séquentielles pour chaque zone verrouillée
  const logoSpring = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const sigSpring = spring({
    frame: Math.max(0, frame - stagger * 0.5),
    fps,
    config: { damping: 20, stiffness: 110 },
  });
  const badgeSpring = spring({
    frame: Math.max(0, frame - stagger),
    fps,
    config: { damping: 16, stiffness: 140 },
  });
  const headlineSpring = spring({
    frame: Math.max(0, frame - stagger * 2),
    fps,
    config: { damping: 15, stiffness: 115 },
  });
  const subSpring = spring({
    frame: Math.max(0, frame - stagger * 3),
    fps,
    config: { damping: 17, stiffness: 115 },
  });
  const ctaSpring = spring({
    frame: Math.max(0, frame - stagger * 4),
    fps,
    config: { damping: 14, stiffness: 130 },
  });
  const offerSpring = spring({
    frame: Math.max(0, frame - stagger * 2.5),
    fps,
    config: { damping: 12, stiffness: 160 },
  });

  // 3. Pulsation douce sur le macaron offre après son apparition
  const offerPulse = motionPlan.badgePulse
    ? 1 + Math.sin(frame / 10) * 0.045
    : 1;

  // 4. Flottement très subtil sur le produit détouré s'il existe
  const productFloatY = Math.sin(frame / 18) * 8;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.background,
        overflow: 'hidden',
      }}
    >
      {/* FOND VISUEL ANIMÉ (Image FLUX / Démo avec zoom caméra ou vidéo Wan I2V) */}
      <AbsoluteFill
        style={{
          transform: `scale(${bgScale})`,
          transformOrigin: 'center center',
        }}
      >
        {motionBgVideoUrl ? (
          <Video
            src={motionBgVideoUrl}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            muted
            loop
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={visualUrl}
            alt="Visuel animé"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )}
      </AbsoluteFill>

      {/* PRODUIT DÉTOURÉ AVEC ENTRÉE SPRING & FLOTTEMENT SUBTIL */}
      {productCutoutUrl && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: isSquare ? '17%' : '20%',
            width: isSquare ? '48%' : '58%',
            height: isSquare ? '42%' : '36%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translate(-50%, ${productFloatY}px) scale(${interpolate(
              badgeSpring,
              [0, 1],
              [0.88, 1]
            )})`,
            opacity: badgeSpring,
            zIndex: 3,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={productCutoutUrl}
            alt="Produit"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              filter: 'drop-shadow(0 28px 38px rgba(0,0,0,0.45))',
            }}
          />
        </div>
      )}

      {/* ÉLÉMENTS GRAPHIQUES SIGNATURES DE LA DA */}
      {signatureElements.map((el: SignatureElement) => {
        const style: React.CSSProperties = {
          ...boxStyle(el.box),
          zIndex: el.zIndex ?? 3,
          opacity: (el.opacity ?? 1) * sigSpring,
        };

        if (el.type === 'gradient_overlay') {
          return (
            <div
              key={el.id}
              style={{
                ...style,
                background: `linear-gradient(180deg, transparent 0%, ${el.color}CC 45%, ${el.color}FA 100%)`,
              }}
            />
          );
        }
        if (el.type === 'frame') {
          return (
            <div
              key={el.id}
              style={{
                ...style,
                border: `${(el.borderWidth ?? 2) * 2}px solid ${el.color}`,
                borderRadius: `${(el.borderRadius ?? 14) * 2}px`,
                transform: `scale(${interpolate(sigSpring, [0, 1], [1.04, 1])})`,
              }}
            />
          );
        }
        return (
          <div
            key={el.id}
            style={{
              ...style,
              backgroundColor: el.color,
              borderRadius: `${(el.borderRadius ?? 0) * 2}px`,
            }}
          />
        );
      })}

      {/* LOGO VERROUILLÉ */}
      <div
        style={{
          ...boxStyle(layoutZones.logo),
          zIndex: 8,
          display: 'flex',
          alignItems: 'center',
          opacity: logoSpring,
          transform: `translateY(${interpolate(logoSpring, [0, 1], [-24, 0])}px)`,
        }}
      >
        {daProfile.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={daProfile.logoUrl}
            alt={daProfile.companyName}
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          />
        ) : (
          <span
            style={{
              fontFamily: headingFont,
              color: palette.textPrimary,
              fontWeight: 800,
              fontSize: 42,
              letterSpacing: '0.12em',
            }}
          >
            {daProfile.companyName}
          </span>
        )}
      </div>

      {/* BADGE SUPÉRIEUR */}
      {copy.badge && (
        <div
          style={{
            ...boxStyle(layoutZones.badge),
            zIndex: 9,
            display: 'flex',
            alignItems: 'center',
            opacity: badgeSpring,
            transform: `translateX(${interpolate(badgeSpring, [0, 1], [-36, 0])}px)`,
          }}
        >
          <span
            style={{
              backgroundColor: palette.badgeBg,
              color: palette.badgeText,
              fontFamily: bodyFont,
              fontSize: isSquare ? 22 : 26,
              fontWeight: 800,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              padding: '12px 28px',
              borderRadius: 999,
            }}
          >
            {copy.badge}
          </span>
        </div>
      )}

      {/* MACARON OFFRE AVEC PULSATION DOUCE */}
      {copy.offerText && (
        <div
          style={{
            ...boxStyle(layoutZones.offerPill),
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: offerSpring,
            transform: `scale(${offerSpring * offerPulse})`,
          }}
        >
          <div
            style={{
              width: isSquare ? 175 : 210,
              height: isSquare ? 175 : 210,
              borderRadius: '50%',
              backgroundColor: palette.accent,
              color: '#FFFFFF',
              fontFamily: headingFont,
              fontWeight: 900,
              fontSize: isSquare ? 42 : 48,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              border: '5px solid rgba(255,255,255,0.35)',
              boxShadow: '0 22px 45px rgba(0,0,0,0.35)',
            }}
          >
            {copy.offerText}
          </div>
        </div>
      )}

      {/* TITRE PRINCIPAL */}
      <div
        style={{
          ...boxStyle(layoutZones.headline),
          zIndex: 9,
          display: 'flex',
          alignItems: 'flex-end',
          textAlign: typography.textAlign,
          opacity: headlineSpring,
          transform: `translateY(${interpolate(headlineSpring, [0, 1], [48, 0])}px)`,
        }}
      >
        <div
          style={{
            fontFamily: headingFont,
            fontWeight: typography.headingWeight,
            textTransform: typography.headingTransform,
            letterSpacing: typography.letterSpacing,
            color: palette.textPrimary,
            fontSize: isSquare ? 62 : 76,
            lineHeight: 1.08,
            width: '100%',
          }}
        >
          {copy.headline}
        </div>
      </div>

      {/* SOUS-TITRE */}
      {copy.subheadline && (
        <div
          style={{
            ...boxStyle(layoutZones.subheadline),
            zIndex: 9,
            display: 'flex',
            alignItems: 'flex-start',
            paddingTop: 12,
            opacity: subSpring,
            transform: `translateY(${interpolate(subSpring, [0, 1], [32, 0])}px)`,
          }}
        >
          <div
            style={{
              fontFamily: bodyFont,
              color: palette.textSecondary,
              fontSize: isSquare ? 28 : 34,
              lineHeight: 1.35,
              width: '100%',
            }}
          >
            {copy.subheadline}
          </div>
        </div>
      )}

      {/* BOUTON CTA */}
      {copy.ctaText && (
        <div
          style={{
            ...boxStyle(layoutZones.cta),
            zIndex: 9,
            display: 'flex',
            alignItems: 'center',
            opacity: ctaSpring,
            transform: `scale(${interpolate(ctaSpring, [0, 1], [0.85, 1])})`,
            transformOrigin: 'left center',
          }}
        >
          <div
            style={{
              backgroundColor: palette.accent,
              color: '#FFFFFF',
              fontFamily: bodyFont,
              fontWeight: 700,
              fontSize: isSquare ? 28 : 34,
              padding: '22px 44px',
              borderRadius: 18,
              boxShadow: '0 16px 32px rgba(0,0,0,0.28)',
            }}
          >
            {copy.ctaText}
          </div>
        </div>
      )}

      {/* PIED DE PAGE */}
      {copy.footerText && (
        <div
          style={{
            ...boxStyle(layoutZones.footer),
            zIndex: 9,
            display: 'flex',
            alignItems: 'center',
            opacity: ctaSpring * 0.85,
          }}
        >
          <div
            style={{
              fontFamily: bodyFont,
              color: palette.textSecondary,
              fontSize: isSquare ? 20 : 24,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {copy.footerText}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
