'use client';

import React, { forwardRef } from 'react';
import type {
  CompanyDAProfile,
  PosterCopyContent,
  PosterFormat,
  RelativeBox,
  SignatureElement,
} from '@/types/brand-da';

interface PosterRendererProps {
  daProfile: CompanyDAProfile;
  copy: PosterCopyContent;
  visualUrl: string;
  productCutoutUrl?: string | null;
  format: PosterFormat;
  showLockedZones?: boolean;
  editable?: boolean;
  onCopyChange?: (field: keyof PosterCopyContent, value: string) => void;
  onZoneSelect?: (field: keyof PosterCopyContent) => void;
}

/**
 * Retourne la famille de police CSS correspondant à la configuration de la DA.
 */
export function resolveFontFamily(
  font: 'serif' | 'display' | 'modern' | 'sans'
): string {
  switch (font) {
    case 'serif':
      return 'var(--font-playfair), Georgia, serif';
    case 'display':
      return 'var(--font-montserrat), system-ui, sans-serif';
    case 'modern':
      return 'var(--font-dm-sans), system-ui, sans-serif';
    default:
      return 'var(--font-inter), system-ui, sans-serif';
  }
}

/**
 * Convertit une boîte relative (x%, y%, w%, h%) en style CSS absolu.
 */
function boxToStyle(box: RelativeBox): React.CSSProperties {
  return {
    position: 'absolute',
    left: `${box.x}%`,
    top: `${box.y}%`,
    width: `${box.w}%`,
    height: `${box.h}%`,
  };
}

/**
 * Rend un élément graphique signature de la Direction Artistique.
 */
function renderSignatureElement(el: SignatureElement) {
  const baseStyle: React.CSSProperties = {
    ...boxToStyle(el.box),
    zIndex: el.zIndex ?? 3,
    opacity: el.opacity ?? 1,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    pointerEvents: 'none',
  };

  switch (el.type) {
    case 'gradient_overlay':
      return (
        <div
          key={el.id}
          style={{
            ...baseStyle,
            background: `linear-gradient(180deg, transparent 0%, ${el.color}CC 45%, ${el.color}FA 100%)`,
          }}
        />
      );
    case 'frame':
      return (
        <div
          key={el.id}
          style={{
            ...baseStyle,
            border: `${el.borderWidth ?? 2}px solid ${el.color}`,
            borderRadius: `${el.borderRadius ?? 14}px`,
          }}
        />
      );
    case 'accent_bar':
    case 'ribbon':
    case 'divider':
      return (
        <div
          key={el.id}
          style={{
            ...baseStyle,
            backgroundColor: el.color,
            borderRadius: `${el.borderRadius ?? 0}px`,
          }}
        />
      );
    case 'badge_circle':
      return (
        <div
          key={el.id}
          style={{
            ...baseStyle,
            backgroundColor: el.color,
            borderRadius: '9999px',
          }}
        />
      );
    case 'corner_tag':
      return (
        <div
          key={el.id}
          style={{
            ...baseStyle,
            backgroundColor: el.color,
            borderBottomLeftRadius: `${el.borderRadius ?? 12}px`,
          }}
        />
      );
    default:
      return null;
  }
}

/**
 * Moteur de rendu haute précision d'une affiche publicitaire fidèle à la DA.
 * Compatible avec l'export PNG HD (1080x1920 ou 1080x1080) via html-to-image.
 */
export const PosterRenderer = forwardRef<HTMLDivElement, PosterRendererProps>(
  function PosterRenderer(
    {
      daProfile,
      copy,
      visualUrl,
      productCutoutUrl,
      format,
      showLockedZones = false,
      editable = true,
      onCopyChange,
      onZoneSelect,
    },
    ref
  ) {
    const isSquare = format === '1:1';
    const { palette, typography, layoutZones, signatureElements } = daProfile;

    const headingFont = resolveFontFamily(typography.headingFont);
    const bodyFont = resolveFontFamily(typography.bodyFont);

    const handleInlineBlur = (
      field: keyof PosterCopyContent,
      event: React.FocusEvent<HTMLElement>
    ) => {
      if (!onCopyChange) return;
      const nextValue = event.currentTarget.textContent?.trim() ?? '';
      if (nextValue !== copy[field]) {
        onCopyChange(field, nextValue);
      }
    };

    return (
      <div
        ref={ref}
        className="relative w-full overflow-hidden select-none shadow-poster"
        style={{
          aspectRatio: isSquare ? '1 / 1' : '9 / 16',
          backgroundColor: palette.background,
          borderRadius: '14px',
        }}
      >
        {/* 1. VISUEL PRINCIPAL GÉNÉRÉ (sans texte parasite) */}
        <div
          style={{
            ...boxToStyle(layoutZones.heroVisual),
            zIndex: 1,
          }}
          className="overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={visualUrl}
            alt="Visuel généré dans la DA"
            crossOrigin="anonymous"
            className="h-full w-full object-cover"
          />
        </div>

        {/* 2. PRODUIT DÉTOURÉ AUTOMATIQUEMENT (Fal.ai BiRefNet) */}
        {productCutoutUrl && (
          <div
            className="pointer-events-none absolute left-1/2 flex items-center justify-center"
            style={{
              top: isSquare ? '17%' : '20%',
              width: isSquare ? '48%' : '58%',
              height: isSquare ? '42%' : '36%',
              transform: 'translateX(-50%)',
              zIndex: 3,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={productCutoutUrl}
              alt="Produit détouré"
              crossOrigin="anonymous"
              className="max-h-full max-w-full object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
            />
          </div>
        )}

        {/* 3. ÉLÉMENTS GRAPHIQUES SIGNATURES DE LA DA */}
        {signatureElements.map((el) => renderSignatureElement(el))}

        {/* 4. LOGO VERROUILLÉ DE L'ENTREPRISE */}
        <div
          style={{
            ...boxToStyle(layoutZones.logo),
            zIndex: 8,
          }}
          className="flex items-center"
        >
          {daProfile.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={daProfile.logoUrl}
              alt={daProfile.companyName}
              crossOrigin="anonymous"
              className="max-h-full max-w-full object-contain object-left"
            />
          ) : (
            <span
              style={{
                fontFamily: headingFont,
                color: palette.textPrimary,
                fontWeight: 800,
              }}
              className="text-sm tracking-widest uppercase"
            >
              {daProfile.companyName}
            </span>
          )}
        </div>

        {/* 5. BADGE SUPÉRIEUR */}
        {copy.badge && (
          <div
            style={{
              ...boxToStyle(layoutZones.badge),
              zIndex: 9,
            }}
            className="flex items-center"
            onClick={() => onZoneSelect?.('badge')}
          >
            <span
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={(e) => handleInlineBlur('badge', e)}
              style={{
                backgroundColor: palette.badgeBg,
                color: palette.badgeText,
                fontFamily: bodyFont,
              }}
              className={`inline-flex items-center rounded-full px-3 py-1 font-bold tracking-wider uppercase outline-none ${
                isSquare ? 'text-[9px] sm:text-[10px]' : 'text-[9px] sm:text-[11px]'
              } ${editable ? 'cursor-text hover:ring-2 hover:ring-orange-400/70' : ''}`}
            >
              {copy.badge}
            </span>
          </div>
        )}

        {/* 6. MACARON OFFRE / PRIX */}
        {copy.offerText && (
          <div
            style={{
              ...boxToStyle(layoutZones.offerPill),
              zIndex: 10,
            }}
            className="flex items-center justify-center"
            onClick={() => onZoneSelect?.('offerText')}
          >
            <div
              style={{
                backgroundColor: palette.accent,
                color: '#FFFFFF',
                fontFamily: headingFont,
              }}
              className="flex aspect-square h-full max-h-[76px] items-center justify-center rounded-full px-2 text-center shadow-lg ring-2 ring-white/30"
            >
              <span
                contentEditable={editable}
                suppressContentEditableWarning
                onBlur={(e) => handleInlineBlur('offerText', e)}
                className={`font-extrabold leading-none outline-none ${
                  isSquare ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
                } ${editable ? 'cursor-text' : ''}`}
              >
                {copy.offerText}
              </span>
            </div>
          </div>
        )}

        {/* 7. TITRE PRINCIPAL VERROUILLÉ */}
        <div
          style={{
            ...boxToStyle(layoutZones.headline),
            zIndex: 9,
            textAlign: typography.textAlign,
          }}
          className="flex items-end"
          onClick={() => onZoneSelect?.('headline')}
        >
          <h2
            contentEditable={editable}
            suppressContentEditableWarning
            onBlur={(e) => handleInlineBlur('headline', e)}
            style={{
              fontFamily: headingFont,
              fontWeight: typography.headingWeight,
              textTransform: typography.headingTransform,
              letterSpacing: typography.letterSpacing,
              color: palette.textPrimary,
            }}
            className={`w-full leading-[1.08] outline-none ${
              isSquare
                ? 'text-lg sm:text-xl md:text-2xl'
                : 'text-xl sm:text-2xl md:text-[26px]'
            } ${editable ? 'cursor-text rounded hover:ring-2 hover:ring-orange-400/60' : ''}`}
          >
            {copy.headline}
          </h2>
        </div>

        {/* 8. SOUS-TITRE */}
        {copy.subheadline && (
          <div
            style={{
              ...boxToStyle(layoutZones.subheadline),
              zIndex: 9,
              textAlign: typography.textAlign,
            }}
            className="flex items-start pt-1"
            onClick={() => onZoneSelect?.('subheadline')}
          >
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={(e) => handleInlineBlur('subheadline', e)}
              style={{
                fontFamily: bodyFont,
                color: palette.textSecondary,
              }}
              className={`w-full leading-snug outline-none ${
                isSquare ? 'text-[10px] sm:text-xs' : 'text-[11px] sm:text-[13px]'
              } ${editable ? 'cursor-text rounded hover:ring-2 hover:ring-orange-400/60' : ''}`}
            >
              {copy.subheadline}
            </p>
          </div>
        )}

        {/* 9. BOUTON D'ACTION (CTA) */}
        {copy.ctaText && (
          <div
            style={{
              ...boxToStyle(layoutZones.cta),
              zIndex: 9,
            }}
            className="flex items-center"
            onClick={() => onZoneSelect?.('ctaText')}
          >
            <span
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={(e) => handleInlineBlur('ctaText', e)}
              style={{
                backgroundColor: palette.accent,
                color: '#FFFFFF',
                fontFamily: bodyFont,
              }}
              className={`inline-flex items-center justify-center rounded-lg px-4 py-2 font-bold shadow-md outline-none ${
                isSquare ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-[13px]'
              } ${editable ? 'cursor-text hover:ring-2 hover:ring-white/80' : ''}`}
            >
              {copy.ctaText}
            </span>
          </div>
        )}

        {/* 10. PIED DE PAGE VERROUILLÉ */}
        {copy.footerText && (
          <div
            style={{
              ...boxToStyle(layoutZones.footer),
              zIndex: 9,
            }}
            className="flex items-center"
            onClick={() => onZoneSelect?.('footerText')}
          >
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={(e) => handleInlineBlur('footerText', e)}
              style={{
                fontFamily: bodyFont,
                color: palette.textSecondary,
              }}
              className={`w-full truncate font-semibold tracking-wider uppercase opacity-80 outline-none ${
                isSquare ? 'text-[8px] sm:text-[9px]' : 'text-[9px] sm:text-[10px]'
              } ${editable ? 'cursor-text rounded hover:ring-2 hover:ring-orange-400/60' : ''}`}
            >
              {copy.footerText}
            </p>
          </div>
        )}

        {/* 11. CALQUE PÉDAGOGIQUE : ZONES VERROUILLÉES DE LA DA */}
        {showLockedZones && (
          <div className="pointer-events-none absolute inset-0 z-20">
            {(
              [
                ['logo', 'Zone Logo', '#EB7D3C'],
                ['badge', 'Badge', '#A61F1F'],
                ['offerPill', 'Macaron Offre', '#D97706'],
                ['headline', 'Titre Verrouillé', '#EB7D3C'],
                ['subheadline', 'Sous-titre', '#EB7D3C'],
                ['cta', 'CTA', '#A61F1F'],
                ['footer', 'Pied de page', '#6B625B'],
              ] as const
            ).map(([zoneKey, label, color]) => {
              const z = layoutZones[zoneKey];
              return (
                <div
                  key={zoneKey}
                  style={{
                    ...boxToStyle(z),
                    border: `1.5px dashed ${color}`,
                    backgroundColor: `${color}1A`,
                    borderRadius: '6px',
                  }}
                >
                  <span
                    style={{ backgroundColor: color }}
                    className="absolute -top-3.5 left-0 rounded px-1.5 py-0.5 text-[8px] font-bold text-white shadow-sm whitespace-nowrap"
                  >
                    {label} ({z.x}%, {z.y}%)
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);
