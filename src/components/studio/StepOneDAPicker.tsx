'use client';

import React, { useRef, useState } from 'react';
import { Check, Loader2, Lock, Trash2, UploadCloud } from 'lucide-react';
import type { CompanyDAProfile } from '@/types/brand-da';

interface StepOneDAPickerProps {
  companies: CompanyDAProfile[];
  selectedId: string | null;
  onSelect: (da: CompanyDAProfile) => void;
  onDelete: (id: string) => Promise<void>;
  onImportPoster: (file: File, companyName?: string) => Promise<void>;
  isExtracting: boolean;
  isLoadingCompanies: boolean;
}

/**
 * ÉTAPE 1 : Importer l'affiche modèle de votre entreprise pour en extraire
 * automatiquement la Direction Artistique via Gemini Vision, ou choisir une DA enregistrée.
 */
export function StepOneDAPicker({
  companies,
  selectedId,
  onSelect,
  onDelete,
  onImportPoster,
  isExtracting,
  isLoadingCompanies,
}: StepOneDAPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [companyNameInput, setCompanyNameInput] = useState('');

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    await onImportPoster(file, companyNameInput.trim() || undefined);
    setCompanyNameInput('');
  };

  return (
    <section className="rounded-2xl border border-studio-border bg-white p-4 shadow-card">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-studio-primarySoft text-xs font-bold text-studio-primary ring-1 ring-orange-200">
            1
          </span>
          <h2 className="text-sm font-bold text-studio-ink">
            Direction Artistique (DA)
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-studio-success">
          <Lock className="h-3 w-3" />
          Charte verrouillée
        </span>
      </div>

      {/* Champ optionnel nom d'entreprise avant import */}
      <input
        type="text"
        value={companyNameInput}
        onChange={(e) => setCompanyNameInput(e.target.value)}
        placeholder="Nom de l’entreprise (optionnel)"
        className="mb-2.5 w-full rounded-xl border border-studio-border bg-studio-bg/60 px-3 py-2 text-xs text-studio-ink placeholder:text-stone-400 focus:border-studio-primary focus:bg-white focus:outline-none"
      />

      {/* Zone glisser-déposer principale pour extraire une DA */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !isExtracting && fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-3 py-5 text-center transition ${
          isDragging
            ? 'border-studio-primary bg-studio-primarySoft'
            : 'border-studio-border bg-studio-bg/70 hover:border-studio-primary/70 hover:bg-studio-primarySoft/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        {isExtracting ? (
          <>
            <Loader2 className="mb-1.5 h-5 w-5 animate-spin text-studio-primary" />
            <p className="text-xs font-semibold text-studio-primary">
              Analyse Gemini Vision en cours...
            </p>
            <p className="mt-0.5 text-[11px] text-studio-muted">
              Extraction des couleurs HEX, typos et zones verrouillées
            </p>
          </>
        ) : (
          <>
            <UploadCloud className="mb-1.5 h-6 w-6 text-studio-primary" />
            <p className="text-xs font-bold text-studio-ink">
              Importer une affiche modèle
            </p>
            <p className="mt-0.5 text-[11px] text-studio-muted">
              PNG, JPG ou WebP — extraction automatique de votre DA
            </p>
          </>
        )}
      </div>

      {/* Bibliothèque des DA enregistrées dans Supabase */}
      <div className="mt-3.5">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-studio-muted">
          Mes DA enregistrées ({companies.length})
        </p>

        {isLoadingCompanies ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-studio-border bg-studio-bg/50 py-4 text-xs text-studio-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-studio-primary" />
            Chargement de votre bibliothèque...
          </div>
        ) : companies.length === 0 ? (
          <div className="rounded-xl border border-studio-border bg-studio-bg/50 px-3 py-3 text-center text-[11px] text-studio-muted">
            Aucune DA enregistrée pour le moment. Importez votre première affiche
            modèle ci-dessus pour commencer.
          </div>
        ) : (
          <div className="max-h-[260px] space-y-2 overflow-y-auto pr-0.5">
            {companies.map((da) => {
              const isSelected = da.id === selectedId;
              return (
                <div
                  key={da.id}
                  onClick={() => onSelect(da)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelect(da);
                  }}
                  className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                    isSelected
                      ? 'border-studio-primary bg-studio-primarySoft/80 ring-1 ring-studio-primary/30'
                      : 'border-studio-border bg-white hover:border-orange-200 hover:bg-studio-bg/70'
                  }`}
                >
                  <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-studio-border bg-stone-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={da.referencePosterUrl}
                      alt={da.companyName}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="truncate text-xs font-bold text-studio-ink">
                        {da.companyName}
                      </p>
                      <div className="flex items-center gap-1">
                        {isSelected && (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-studio-primary text-white">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void onDelete(da.id);
                          }}
                          className="rounded p-1 text-stone-400 opacity-0 transition hover:bg-red-50 hover:text-studio-accent group-hover:opacity-100"
                          title="Supprimer cette DA"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <p className="truncate text-[11px] text-studio-muted">
                      {da.sector}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1">
                      {[
                        da.palette.primary,
                        da.palette.accent,
                        da.palette.background,
                        da.palette.surface,
                      ].map((hex, idx) => (
                        <span
                          key={`${da.id}-${idx}`}
                          style={{ backgroundColor: hex }}
                          className="h-3.5 w-3.5 rounded-full border border-stone-300/80 shadow-sm"
                          title={hex}
                        />
                      ))}
                      <span className="ml-1 text-[10px] font-medium text-studio-muted">
                        {da.typography.headingFont}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
