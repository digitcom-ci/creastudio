'use client';

import React, { useRef, useState } from 'react';
import { Check, Copy, Lock, Palette, Type, Upload } from 'lucide-react';
import type { CompanyDAProfile, PosterCopyContent } from '@/types/brand-da';

interface RightCustomizePanelProps {
  daProfile: CompanyDAProfile | null;
  copy: PosterCopyContent | null;
  onCopyChange: (field: keyof PosterCopyContent, value: string) => void;
  onLogoReplace: (logoDataUrl: string) => void;
}

/**
 * Colonne Droite : Personnalisation rapide en direct des textes générés,
 * consultation de la palette HEX verrouillée et remplacement du logo entreprise.
 */
export function RightCustomizePanel({
  daProfile,
  copy,
  onCopyChange,
  onLogoReplace,
}: RightCustomizePanelProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleCopyHex = (hex: string) => {
    void navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1500);
  };

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLogoReplace(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  if (!daProfile) {
    return (
      <aside className="rounded-2xl border border-studio-border bg-white p-5 text-center shadow-card">
        <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-studio-primarySoft text-studio-primary">
          <Palette className="h-5 w-5" />
        </div>
        <h2 className="text-sm font-bold text-studio-ink">
          Personnalisation & Charte
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-studio-muted">
          Dès que vous importez une affiche modèle à l’étape 1, sa palette HEX
          verrouillée, son logo et l’éditeur de textes en direct apparaîtront
          ici.
        </p>
      </aside>
    );
  }

  const paletteEntries = [
    { label: 'Primaire', hex: daProfile.palette.primary },
    { label: 'Accent', hex: daProfile.palette.accent },
    { label: 'Fond', hex: daProfile.palette.background },
    { label: 'Texte', hex: daProfile.palette.textPrimary },
    { label: 'Badge', hex: daProfile.palette.badgeBg },
  ];

  return (
    <aside className="space-y-4">
      {/* Bloc Édition rapide des textes */}
      <section className="rounded-2xl border border-studio-border bg-white p-4 shadow-card">
        <div className="mb-3 flex items-center gap-2">
          <Type className="h-4 w-4 text-studio-primary" />
          <h2 className="text-sm font-bold text-studio-ink">
            Édition rapide des textes
          </h2>
        </div>

        {!copy ? (
          <p className="rounded-xl bg-studio-bg px-3 py-3 text-xs text-studio-muted">
            Générez votre première affiche à l’étape 2 pour éditer ses textes en
            direct.
          </p>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-studio-muted">
                Badge supérieur
              </label>
              <input
                type="text"
                value={copy.badge}
                onChange={(e) => onCopyChange('badge', e.target.value)}
                className="w-full rounded-lg border border-studio-border bg-studio-bg/50 px-2.5 py-1.5 text-xs text-studio-ink focus:border-studio-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-studio-muted">
                Titre principal
              </label>
              <textarea
                rows={2}
                value={copy.headline}
                onChange={(e) => onCopyChange('headline', e.target.value)}
                className="w-full resize-none rounded-lg border border-studio-border bg-studio-bg/50 px-2.5 py-1.5 text-xs font-semibold text-studio-ink focus:border-studio-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-studio-muted">
                Sous-titre
              </label>
              <textarea
                rows={2}
                value={copy.subheadline}
                onChange={(e) => onCopyChange('subheadline', e.target.value)}
                className="w-full resize-none rounded-lg border border-studio-border bg-studio-bg/50 px-2.5 py-1.5 text-xs text-studio-ink focus:border-studio-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-studio-muted">
                  Offre / Prix
                </label>
                <input
                  type="text"
                  value={copy.offerText}
                  onChange={(e) => onCopyChange('offerText', e.target.value)}
                  placeholder="-20% ou 19,90€"
                  className="w-full rounded-lg border border-studio-border bg-studio-bg/50 px-2.5 py-1.5 text-xs font-semibold text-studio-ink focus:border-studio-primary focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-studio-muted">
                  Bouton (CTA)
                </label>
                <input
                  type="text"
                  value={copy.ctaText}
                  onChange={(e) => onCopyChange('ctaText', e.target.value)}
                  className="w-full rounded-lg border border-studio-border bg-studio-bg/50 px-2.5 py-1.5 text-xs text-studio-ink focus:border-studio-primary focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-studio-muted">
                Pied de page
              </label>
              <input
                type="text"
                value={copy.footerText}
                onChange={(e) => onCopyChange('footerText', e.target.value)}
                className="w-full rounded-lg border border-studio-border bg-studio-bg/50 px-2.5 py-1.5 text-xs text-studio-ink focus:border-studio-primary focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>

      {/* Bloc Palette HEX verrouillée */}
      <section className="rounded-2xl border border-studio-border bg-white p-4 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-studio-primary" />
            <h2 className="text-sm font-bold text-studio-ink">
              Palette DA verrouillée
            </h2>
          </div>
          <Lock className="h-3.5 w-3.5 text-studio-success" />
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {paletteEntries.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleCopyHex(item.hex)}
              className="flex items-center justify-between rounded-lg border border-studio-border bg-studio-bg/50 px-2.5 py-1.5 text-xs transition hover:border-studio-primary/50 hover:bg-white"
            >
              <span className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: item.hex }}
                  className="h-4 w-4 rounded-md border border-stone-300 shadow-sm"
                />
                <span className="font-medium text-studio-ink">{item.label}</span>
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-studio-muted">
                {item.hex}
                {copiedHex === item.hex ? (
                  <Check className="h-3 w-3 text-studio-success" />
                ) : (
                  <Copy className="h-3 w-3 opacity-60" />
                )}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-xl bg-studio-bg p-2.5">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-studio-muted">
            Règles verrouillées
          </p>
          <ul className="space-y-1 text-[11px] text-stone-700">
            {daProfile.lockedRules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-studio-success" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Bloc Logo de l'entreprise */}
      <section className="rounded-2xl border border-studio-border bg-white p-4 shadow-card">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-sm font-bold text-studio-ink">
            Logo de l’entreprise
          </h2>
          <span className="text-[10px] font-medium text-studio-muted">
            PNG / SVG
          </span>
        </div>

        <div
          className="mb-3 flex h-14 items-center justify-center rounded-xl border border-studio-border p-2"
          style={{ backgroundColor: daProfile.palette.background }}
        >
          {daProfile.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={daProfile.logoUrl}
              alt={daProfile.companyName}
              className="max-h-10 max-w-full object-contain"
            />
          ) : (
            <span className="text-xs font-semibold text-white/80">
              Aucun logo importé
            </span>
          )}
        </div>

        <input
          ref={logoInputRef}
          type="file"
          accept="image/png,image/svg+xml,image/jpeg,image/webp"
          className="hidden"
          onChange={handleLogoFile}
        />

        <button
          type="button"
          onClick={() => logoInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-studio-border bg-studio-bg/60 px-3 py-2 text-xs font-semibold text-studio-ink transition hover:border-studio-primary hover:bg-white hover:text-studio-primary"
        >
          <Upload className="h-3.5 w-3.5 text-studio-primary" />
          Importer / remplacer le logo
        </button>
      </section>
    </aside>
  );
}
