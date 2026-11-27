'use client';

import React from 'react';
import {
  Download,
  Film,
  Info,
  Layers,
  Loader2,
  RectangleVertical,
  Sparkles,
  Square,
} from 'lucide-react';
import type { IntegrationStatus, PosterFormat } from '@/types/brand-da';

interface TopBarProps {
  format: PosterFormat;
  onFormatChange: (format: PosterFormat) => void;
  credits: number;
  activeTab: 'static' | 'motion';
  onExportPng: () => void;
  onExportMotion: () => void;
  isExportingPng: boolean;
  isExportingMotion: boolean;
  integrationStatus: IntegrationStatus | null;
}

/**
 * Barre supérieure lumineuse BrandDA Studio :
 * - Bandeau discret Mode Démo si les clés API ne sont pas configurées
 * - Logo BrandDA Studio
 * - Sélecteur de format (Story 9:16 / Post 1:1)
 * - Compteur de crédits + Bouton d'export HD
 */
export function TopBar({
  format,
  onFormatChange,
  credits,
  activeTab,
  onExportPng,
  onExportMotion,
  isExportingPng,
  isExportingMotion,
  integrationStatus,
}: TopBarProps) {
  const showDemoBanner = integrationStatus?.demoMode ?? true;

  return (
    <header className="sticky top-0 z-30 border-b border-studio-border bg-white/95 backdrop-blur">
      {/* Bandeau discret Mode Démo */}
      {showDemoBanner && (
        <div className="border-b border-blue-100 bg-blue-50/90 px-4 py-1.5 text-center text-xs font-medium text-blue-800">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 text-studio-primary" />
            <span>
              <strong>Mode Démo actif</strong> — Ajoutez vos clés API dans{' '}
              <code className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[11px]">
                .env.local
              </code>{' '}
              pour connecter Gemini, Fal.ai et Supabase.
            </span>
          </span>
        </div>
      )}

      {/* Barre principale */}
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Identité produit */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-studio-primary text-white shadow-sm">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-studio-ink">
                CREA Studio
              </h1>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-studio-success ring-1 ring-emerald-200">
                DA Verrouillée
              </span>
            </div>
            <p className="text-[11px] text-studio-muted">
              Affiches publicitaires HD & Stories Motion fidèles à votre charte
            </p>
          </div>
        </div>

        {/* Sélecteur de format (Story 9:16 / Post 1:1) */}
        <div className="flex items-center rounded-xl border border-studio-border bg-studio-bg p-1">
          <button
            type="button"
            onClick={() => onFormatChange('9:16')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              format === '9:16'
                ? 'bg-white text-studio-primary shadow-sm ring-1 ring-studio-border'
                : 'text-studio-muted hover:text-studio-ink'
            }`}
          >
            <RectangleVertical className="h-3.5 w-3.5" />
            Story 9:16
          </button>
          <button
            type="button"
            onClick={() => onFormatChange('1:1')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              format === '1:1'
                ? 'bg-white text-studio-primary shadow-sm ring-1 ring-studio-border'
                : 'text-studio-muted hover:text-studio-ink'
            }`}
          >
            <Square className="h-3.5 w-3.5" />
            Post Carré 1:1
          </button>
        </div>

        {/* Compteur de crédits + Bouton Export */}
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-studio-border bg-studio-bg px-3 py-1.5 text-xs font-semibold text-studio-ink">
            <Sparkles className="h-3.5 w-3.5 text-studio-primary" />
            <span>{credits}</span>
            <span className="font-normal text-studio-muted">crédits</span>
          </div>

          {activeTab === 'static' ? (
            <button
              type="button"
              onClick={onExportPng}
              disabled={isExportingPng}
              className="inline-flex items-center gap-2 rounded-xl bg-studio-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-studio-primaryHover disabled:opacity-60"
            >
              {isExportingPng ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Exporter PNG HD
            </button>
          ) : (
            <button
              type="button"
              onClick={onExportMotion}
              disabled={isExportingMotion}
              className="inline-flex items-center gap-2 rounded-xl bg-studio-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-studio-primaryHover disabled:opacity-60"
            >
              {isExportingMotion ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              Exporter MP4
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
