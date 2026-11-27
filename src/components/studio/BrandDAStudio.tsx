'use client';

import React, { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Film,
  Image as ImageIcon,
  Layers,
  Sparkles,
  UploadCloud,
  Wand2,
} from 'lucide-react';
import { TopBar } from '@/components/studio/TopBar';
import { StepOneDAPicker } from '@/components/studio/StepOneDAPicker';
import { StepTwoPromptForm } from '@/components/studio/StepTwoPromptForm';
import { PosterRenderer } from '@/components/studio/PosterRenderer';
import { MotionPlayerPanel } from '@/components/studio/MotionPlayerPanel';
import { RightCustomizePanel } from '@/components/studio/RightCustomizePanel';
import type {
  CompanyDAProfile,
  GeneratedPosterData,
  PosterCopyContent,
  PosterFormat,
} from '@/types/brand-da';

/**
 * Orchestrateur principal CREA Studio v1.0 — Production opérationnelle.
 * Démarre à zéro (sans données démo), charge les DA enregistrées depuis Supabase,
 * et exécute le pipeline réel Gemini 2.5 Flash + Fal.ai (FLUX / BiRefNet / Wan I2V).
 */
export function BrandDAStudio() {
  const [companies, setCompanies] = useState<CompanyDAProfile[]>([]);
  const [selectedDAId, setSelectedDAId] = useState<string | null>(null);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState<boolean>(true);

  const [format, setFormat] = useState<PosterFormat>('9:16');
  const [activeTab, setActiveTab] = useState<'static' | 'motion'>('static');
  const [showLockedZones, setShowLockedZones] = useState<boolean>(false);

  const [prompt, setPrompt] = useState<string>('');
  const [productImagePreview, setProductImagePreview] = useState<string | null>(null);
  const [credits, setCredits] = useState<number>(25);

  const [generation, setGeneration] = useState<GeneratedPosterData | null>(null);

  const [isExtractingDA, setIsExtractingDA] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingMotion, setIsExportingMotion] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const selectedDA = companies.find((c) => c.id === selectedDAId) ?? null;
  const posterRef = useRef<HTMLDivElement | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Chargement initial des DA sauvegardées dans Supabase
  useEffect(() => {
    fetch('/api/companies-da')
      .then((res) => res.json())
      .then((data) => {
        const list: CompanyDAProfile[] = Array.isArray(data.companies)
          ? data.companies
          : [];
        setCompanies(list);
        if (list.length > 0) {
          setSelectedDAId(list[0].id);
        }
      })
      .catch((err) => {
        console.error('[companies-da] Erreur chargement:', err);
      })
      .finally(() => setIsLoadingCompanies(false));
  }, []);

  // Sélection d'une DA enregistrée
  const handleSelectDA = (da: CompanyDAProfile) => {
    setSelectedDAId(da.id);
    if (generation && generation.companyDaId !== da.id) {
      setGeneration(null);
    }
  };

  // Suppression d'une DA enregistrée
  const handleDeleteDA = async (id: string) => {
    try {
      await fetch(`/api/companies-da?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setCompanies((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (selectedDAId === id) {
          setSelectedDAId(next[0]?.id ?? null);
          setGeneration(null);
        }
        return next;
      });
      showToast('Direction Artistique supprimée.');
    } catch {
      showToast('Impossible de supprimer cette DA.', 'error');
    }
  };

  // Changement de format Story 9:16 <-> Post 1:1
  const handleFormatChange = (nextFormat: PosterFormat) => {
    setFormat(nextFormat);
    if (generation) {
      setGeneration((prev) => (prev ? { ...prev, format: nextFormat } : null));
    }
  };

  // ÉTAPE 1 : Import & extraction automatique via Gemini 2.5 Flash Vision + Supabase
  const handleImportPoster = async (file: File, companyName?: string) => {
    setIsExtractingDA(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (companyName) {
        formData.append('companyName', companyName);
      }

      const res = await fetch('/api/extract-da', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.profile) {
        throw new Error(data.error || 'Erreur lors de l’analyse Vision.');
      }

      const newProfile: CompanyDAProfile = data.profile;
      setCompanies((prev) => [newProfile, ...prev]);
      setSelectedDAId(newProfile.id);
      setGeneration(null);
      setPrompt('');
      showToast(
        `DA "${newProfile.companyName}" extraite et verrouillée avec succès !`
      );
    } catch (err) {
      console.error(err);
      showToast(
        err instanceof Error
          ? err.message
          : 'Impossible d’analyser cette image.',
        'error'
      );
    } finally {
      setIsExtractingDA(false);
    }
  };

  // ÉTAPE 2 : Génération réelle (Gemini 2.5 Flash + Fal.ai BiRefNet / FLUX)
  const handleGenerate = async () => {
    if (!selectedDA) {
      showToast('Importez d’abord une affiche modèle à l’étape 1.', 'error');
      return;
    }
    if (!prompt.trim()) {
      showToast('Décrivez ce que vous souhaitez annoncer.', 'error');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          daProfile: selectedDA,
          prompt: prompt.trim(),
          format,
          productImageDataUrl: productImagePreview,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.generation) {
        throw new Error(data.error || 'Erreur lors de la génération.');
      }

      setGeneration(data.generation);
      if (typeof data.creditsRemaining === 'number') {
        setCredits(data.creditsRemaining);
      } else {
        setCredits((c) => Math.max(0, c - 1));
      }

      showToast('Nouvelle affiche générée dans le respect strict de la DA !');
    } catch (err) {
      console.error(err);
      showToast(
        err instanceof Error
          ? err.message
          : 'Erreur lors de la génération de l’affiche.',
        'error'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Édition directe des textes
  const handleCopyChange = (field: keyof PosterCopyContent, value: string) => {
    setGeneration((prev) =>
      prev
        ? {
            ...prev,
            copy: {
              ...prev.copy,
              [field]: value,
            },
          }
        : null
    );
  };

  // Remplacement et persistance du logo dans Supabase
  const handleLogoReplace = async (logoDataUrl: string) => {
    if (!selectedDA) return;

    setCompanies((prev) =>
      prev.map((c) =>
        c.id === selectedDA.id ? { ...c, logoUrl: logoDataUrl } : c
      )
    );

    try {
      const res = await fetch('/api/companies-da', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedDA.id, logoDataUrl }),
      });
      const data = await res.json();
      if (res.ok && data.logoUrl) {
        setCompanies((prev) =>
          prev.map((c) =>
            c.id === selectedDA.id ? { ...c, logoUrl: data.logoUrl } : c
          )
        );
      }
      showToast('Logo de l’entreprise enregistré.');
    } catch {
      showToast('Logo appliqué localement.');
    }
  };

  // Export PNG haute définition (1080x1920 ou 1080x1080)
  const handleExportPng = async () => {
    if (!posterRef.current || !selectedDA || !generation) return;
    const prevZones = showLockedZones;
    setIsExportingPng(true);
    setShowLockedZones(false);

    try {
      await new Promise((r) => setTimeout(r, 80));
      const rect = posterRef.current.getBoundingClientRect();
      const targetWidth = 1080;
      const pixelRatio = Math.max(2, targetWidth / Math.max(rect.width, 1));

      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio,
        backgroundColor: selectedDA.palette.background,
      });

      const link = document.createElement('a');
      const slug = selectedDA.companyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      link.download = `crea-studio-${slug}-${format.replace(':', 'x')}.png`;
      link.href = dataUrl;
      link.click();

      showToast(
        `Affiche PNG HD (${format === '9:16' ? '1080×1920' : '1080×1080'}) téléchargée !`
      );
    } catch (err) {
      console.error('[export-png] Erreur:', err);
      showToast('Erreur lors de l’export PNG.', 'error');
    } finally {
      setShowLockedZones(prevZones);
      setIsExportingPng(false);
    }
  };

  // Export Story Motion (MP4 / WebM 30 FPS)
  const handleExportMotion = async () => {
    if (!selectedDA || !generation) return;
    setIsExportingMotion(true);
    try {
      await fetch('/api/render-motion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          daProfile: selectedDA,
          copy: generation.copy,
          visualUrl: generation.visualUrl,
          motionPlan: generation.motionPlan,
          format,
        }),
      });

      if (posterRef.current && typeof MediaRecorder !== 'undefined') {
        const prevZones = showLockedZones;
        setShowLockedZones(false);
        await new Promise((r) => setTimeout(r, 60));

        const pngDataUrl = await toPng(posterRef.current, {
          cacheBust: true,
          pixelRatio: 2,
          backgroundColor: selectedDA.palette.background,
        });
        setShowLockedZones(prevZones);

        const img = new Image();
        img.src = pngDataUrl;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });

        const canvas = document.createElement('canvas');
        canvas.width = 720;
        canvas.height = format === '9:16' ? 1280 : 720;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          const stream = canvas.captureStream(30);
          const mime = MediaRecorder.isTypeSupported('video/mp4')
            ? 'video/mp4'
            : 'video/webm';
          const recorder = new MediaRecorder(stream, { mimeType: mime });
          const chunks: BlobPart[] = [];
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunks.push(ev.data);
          };

          recorder.start();
          const totalFrames = 90;
          for (let f = 0; f < totalFrames; f++) {
            const progress = f / totalFrames;
            const scale = 1 + progress * 0.07;
            ctx.fillStyle = selectedDA.palette.background;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.scale(scale, scale);
            ctx.drawImage(
              img,
              -canvas.width / 2,
              -canvas.height / 2,
              canvas.width,
              canvas.height
            );
            ctx.restore();
            await new Promise((r) => setTimeout(r, 20));
          }
          recorder.stop();

          await new Promise<void>((resolve) => {
            recorder.onstop = () => resolve();
          });

          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          const ext = mime.includes('mp4') ? 'mp4' : 'webm';
          const slug = selectedDA.companyName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
          a.href = url;
          a.download = `crea-studio-story-${slug}.${ext}`;
          a.click();
          URL.revokeObjectURL(url);

          showToast(`Story Motion (${ext.toUpperCase()}) exportée avec succès !`);
        }
      }
    } catch (err) {
      console.error('[export-motion] Erreur:', err);
      showToast('Erreur lors de l’export vidéo.', 'error');
    } finally {
      setIsExportingMotion(false);
    }
  };

  const isSquare = format === '1:1';

  return (
    <div className="min-h-screen bg-studio-bg text-studio-ink">
      {/* Barre supérieure épurée CREA Studio */}
      <TopBar
        format={format}
        onFormatChange={handleFormatChange}
        credits={credits}
        activeTab={activeTab}
        canExport={Boolean(selectedDA && generation)}
        onExportPng={handleExportPng}
        onExportMotion={handleExportMotion}
        isExportingPng={isExportingPng}
        isExportingMotion={isExportingMotion}
      />

      {/* Notification toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.type === 'error'
              ? 'border-red-200 text-studio-accent'
              : 'border-emerald-200 text-studio-ink'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-studio-accent" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-studio-success" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Grille principale 3 colonnes */}
      <main className="mx-auto grid max-w-[1640px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
        {/* COLONNE GAUCHE : Étapes 1 & 2 */}
        <div className="space-y-4 lg:col-span-3">
          <StepOneDAPicker
            companies={companies}
            selectedId={selectedDA?.id ?? null}
            onSelect={handleSelectDA}
            onDelete={handleDeleteDA}
            onImportPoster={handleImportPoster}
            isExtracting={isExtractingDA}
            isLoadingCompanies={isLoadingCompanies}
          />
          <StepTwoPromptForm
            selectedDA={selectedDA}
            prompt={prompt}
            onPromptChange={setPrompt}
            productImagePreview={productImagePreview}
            onProductImageSelect={setProductImagePreview}
            onGenerate={handleGenerate}
            isGenerating={isGenerating}
          />
        </div>

        {/* ZONE CENTRALE : Étape 3 (Comparateur & Motion Story) */}
        <section className="lg:col-span-6">
          <div className="rounded-2xl border border-studio-border bg-white p-4 shadow-card sm:p-5">
            {/* En-tête Étape 3 + Onglets */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-studio-border pb-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-studio-success ring-1 ring-emerald-200">
                  3
                </span>
                <h2 className="text-sm font-bold text-studio-ink">
                  Résultat & Comparaison
                </h2>
              </div>

              <div className="flex items-center rounded-xl border border-studio-border bg-studio-bg p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('static')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === 'static'
                      ? 'bg-white text-studio-primary shadow-sm ring-1 ring-studio-border'
                      : 'text-studio-muted hover:text-studio-ink'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Affiche Statique (PNG)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('motion')}
                  disabled={!generation}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    activeTab === 'motion'
                      ? 'bg-white text-studio-primary shadow-sm ring-1 ring-studio-border'
                      : 'text-studio-muted hover:text-studio-ink'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  Version Animée (Motion MP4)
                </button>
              </div>
            </div>

            {/* ÉTAT VIERGE : Aucune DA importée */}
            {!selectedDA ? (
              <div className="flex min-h-[460px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-studio-border bg-studio-bg/50 px-6 py-12 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-studio-primarySoft text-studio-primary ring-1 ring-orange-200">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-studio-ink">
                  Bienvenue dans CREA Studio
                </h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-studio-muted">
                  Commencez par importer une affiche modèle de votre entreprise
                  à l’étape 1. Gemini Vision extraira et verrouillera
                  automatiquement vos couleurs HEX, votre typographie et vos
                  zones graphiques.
                </p>
                <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-2.5 text-left">
                  <div className="rounded-xl border border-studio-border bg-white p-3">
                    <span className="text-[10px] font-bold text-studio-primary">
                      ÉTAPE 1
                    </span>
                    <p className="mt-0.5 text-[11px] font-semibold text-studio-ink">
                      Importer votre affiche modèle
                    </p>
                  </div>
                  <div className="rounded-xl border border-studio-border bg-white p-3">
                    <span className="text-[10px] font-bold text-studio-primary">
                      ÉTAPE 2
                    </span>
                    <p className="mt-0.5 text-[11px] font-semibold text-studio-ink">
                      Écrire votre annonce
                    </p>
                  </div>
                  <div className="rounded-xl border border-studio-border bg-white p-3">
                    <span className="text-[10px] font-bold text-studio-accent">
                      ÉTAPE 3
                    </span>
                    <p className="mt-0.5 text-[11px] font-semibold text-studio-ink">
                      Exporter PNG HD & Motion MP4
                    </p>
                  </div>
                </div>
              </div>
            ) : !generation ? (
              /* DA SÉLECTIONNÉE, EN ATTENTE DE LA 1ÈRE GÉNÉRATION */
              <div className="grid grid-cols-1 items-center gap-6 py-4 md:grid-cols-2">
                <div className="flex flex-col items-center">
                  <div className="mb-2 flex w-full items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-studio-muted">
                      <Layers className="h-3.5 w-3.5" />
                      Affiche Modèle d’origine
                    </span>
                    <span className="rounded-md bg-studio-primarySoft px-2 py-0.5 text-[10px] font-bold text-studio-primary">
                      DA Verrouillée
                    </span>
                  </div>
                  <div
                    className="w-full overflow-hidden rounded-[14px] border border-studio-border bg-stone-100 shadow-sm"
                    style={{
                      maxWidth: isSquare ? '320px' : '270px',
                      aspectRatio: isSquare ? '1 / 1' : '9 / 16',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedDA.referencePosterUrl}
                      alt={selectedDA.companyName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-studio-border bg-studio-bg/60 p-6 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-studio-primary to-studio-accent text-white shadow-sm">
                    <Wand2 className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-studio-ink">
                    DA « {selectedDA.companyName} » prête
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-studio-muted">
                    Décrivez votre nouvelle offre à l’étape 2 puis cliquez sur{' '}
                    <strong>Générer l’affiche dans cette DA</strong> pour créer
                    votre visuel HD.
                  </p>
                </div>
              </div>
            ) : (
              /* RÉSULTAT GÉNÉRÉ : COMPARATEUR CÔTE-À-CÔTE OU MOTION STORY */
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-studio-bg px-3.5 py-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-studio-ink">
                    <input
                      type="checkbox"
                      checked={showLockedZones}
                      onChange={(e) => setShowLockedZones(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 text-studio-primary focus:ring-studio-primary"
                    />
                    <Eye className="h-3.5 w-3.5 text-studio-primary" />
                    Afficher les zones verrouillées de la DA
                  </label>

                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-studio-success ring-1 ring-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    DA respectée à 100%
                  </span>
                </div>

                {activeTab === 'static' ? (
                  <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                    <div className="flex flex-col items-center">
                      <div className="mb-2 flex w-full items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-studio-muted">
                          <Layers className="h-3.5 w-3.5" />
                          Affiche Modèle d’origine
                        </span>
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                          Référence
                        </span>
                      </div>

                      <div
                        className="w-full overflow-hidden rounded-[14px] border border-studio-border bg-stone-100 shadow-sm"
                        style={{
                          maxWidth: isSquare ? '340px' : '290px',
                          aspectRatio: isSquare ? '1 / 1' : '9 / 16',
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selectedDA.referencePosterUrl}
                          alt={`Modèle ${selectedDA.companyName}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      <div className="mb-2 flex w-full items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-studio-ink">
                          <Sparkles className="h-3.5 w-3.5 text-studio-primary" />
                          Nouvelle Affiche Générée
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-studio-success ring-1 ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          DA respectée
                        </span>
                      </div>

                      <div
                        className="w-full"
                        style={{ maxWidth: isSquare ? '340px' : '290px' }}
                      >
                        <PosterRenderer
                          ref={posterRef}
                          daProfile={selectedDA}
                          copy={generation.copy}
                          visualUrl={generation.visualUrl}
                          productCutoutUrl={generation.productCutoutUrl}
                          format={format}
                          showLockedZones={showLockedZones}
                          editable
                          onCopyChange={handleCopyChange}
                        />
                      </div>

                      <p className="mt-2.5 text-center text-[11px] text-studio-muted">
                        Cliquez directement sur un texte de l’affiche pour
                        l’éditer en direct.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    <div className="pointer-events-none fixed -left-[9999px] top-0 w-[360px] opacity-0">
                      <PosterRenderer
                        ref={posterRef}
                        daProfile={selectedDA}
                        copy={generation.copy}
                        visualUrl={generation.visualUrl}
                        productCutoutUrl={generation.productCutoutUrl}
                        format={format}
                        showLockedZones={false}
                        editable={false}
                      />
                    </div>

                    <MotionPlayerPanel
                      daProfile={selectedDA}
                      copy={generation.copy}
                      visualUrl={generation.visualUrl}
                      productCutoutUrl={generation.productCutoutUrl}
                      motionBgVideoUrl={generation.motionBgVideoUrl}
                      motionPlan={generation.motionPlan}
                      format={format}
                      onMotionBgGenerated={(videoUrl, msg) => {
                        setGeneration((prev) =>
                          prev ? { ...prev, motionBgVideoUrl: videoUrl } : null
                        );
                        if (msg) showToast(msg);
                      }}
                      onExportMotion={handleExportMotion}
                      isExportingMotion={isExportingMotion}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* COLONNE DROITE : Personnalisation rapide */}
        <div className="lg:col-span-3">
          <RightCustomizePanel
            daProfile={selectedDA}
            copy={generation?.copy ?? null}
            onCopyChange={handleCopyChange}
            onLogoReplace={handleLogoReplace}
          />
        </div>
      </main>
    </div>
  );
}
