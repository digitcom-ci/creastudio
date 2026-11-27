'use client';

import React, { useRef } from 'react';
import { ImagePlus, Loader2, Sparkles, Wand2, X } from 'lucide-react';
import type { CompanyDAProfile } from '@/types/brand-da';

interface StepTwoPromptFormProps {
  selectedDA: CompanyDAProfile | null;
  prompt: string;
  onPromptChange: (value: string) => void;
  productImagePreview: string | null;
  onProductImageSelect: (dataUrl: string | null) => void;
  onGenerate: () => void;
  isGenerating: boolean;
}

/**
 * ÉTAPE 2 : Écrire ce que l'on souhaite annoncer + photo produit optionnelle
 * (détourage auto via Fal.ai BiRefNet) + lancement de la génération réelle.
 */
export function StepTwoPromptForm({
  selectedDA,
  prompt,
  onPromptChange,
  productImagePreview,
  onProductImageSelect,
  onGenerate,
  isGenerating,
}: StepTwoPromptFormProps) {
  const productInputRef = useRef<HTMLInputElement | null>(null);

  const handleProductUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onProductImageSelect(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const disabled = !selectedDA || isGenerating;

  return (
    <section
      className={`rounded-2xl border border-studio-border bg-white p-4 shadow-card transition ${
        !selectedDA ? 'opacity-70' : ''
      }`}
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-studio-primarySoft text-xs font-bold text-studio-primary ring-1 ring-orange-200">
          2
        </span>
        <h2 className="text-sm font-bold text-studio-ink">
          Que voulez-vous annoncer ?
        </h2>
      </div>

      <textarea
        rows={4}
        value={prompt}
        disabled={!selectedDA}
        onChange={(e) => onPromptChange(e.target.value)}
        placeholder={
          selectedDA
            ? `Décrivez votre offre, événement ou lancement pour ${selectedDA.companyName}...`
            : 'Importez d’abord une affiche modèle à l’étape 1...'
        }
        className="w-full resize-none rounded-xl border border-studio-border bg-studio-bg/60 p-3 text-xs leading-relaxed text-studio-ink placeholder:text-stone-400 focus:border-studio-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 disabled:cursor-not-allowed"
      />

      {/* Suggestions extraites de la DA */}
      {selectedDA && selectedDA.examplePrompts.length > 0 && (
        <div className="mt-2.5">
          <p className="mb-1.5 text-[11px] font-semibold text-studio-muted">
            Idées rapides pour {selectedDA.companyName} :
          </p>
          <div className="flex flex-col gap-1.5">
            {selectedDA.examplePrompts.slice(0, 3).map((example, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onPromptChange(example)}
                className="truncate rounded-lg border border-studio-border bg-studio-bg/60 px-2.5 py-1.5 text-left text-[11px] text-stone-700 transition hover:border-studio-primary/60 hover:bg-studio-primarySoft/70 hover:text-studio-accent"
                title={example}
              >
                <Sparkles className="mr-1.5 inline h-3 w-3 text-studio-primary" />
                {example}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Upload photo produit brute (détourage auto BiRefNet) */}
      <div className="mt-3">
        <input
          ref={productInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleProductUpload}
        />

        {productImagePreview ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-2">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={productImagePreview}
                alt="Produit importé"
                className="h-10 w-10 rounded-lg border border-white bg-white object-contain p-0.5"
              />
              <div>
                <p className="text-xs font-semibold text-emerald-900">
                  Photo produit prête
                </p>
                <p className="text-[10px] text-emerald-700">
                  Détourage automatique BiRefNet activé
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onProductImageSelect(null)}
              className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
              title="Retirer la photo produit"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!selectedDA}
            onClick={() => productInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-studio-border bg-white px-3 py-2 text-xs font-semibold text-studio-ink transition hover:border-studio-primary hover:bg-studio-primarySoft/60 hover:text-studio-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4 text-studio-primary" />
            Ajouter une photo produit (détourage auto)
          </button>
        )}
      </div>

      {/* Gros bouton principal aux couleurs CREA Studio */}
      <button
        type="button"
        onClick={onGenerate}
        disabled={disabled || !prompt.trim()}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-studio-primary to-studio-accent px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Génération Gemini + FLUX en cours...
          </>
        ) : (
          <>
            <Wand2 className="h-4 w-4" />
            Générer l’affiche dans cette DA
          </>
        )}
      </button>
    </section>
  );
}
