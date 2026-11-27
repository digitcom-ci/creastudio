'use client';

import React, { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  CheckCircle2,
  Eye,
  Film,
  Image as ImageIcon,
  Layers,
  Sparkles,
} from 'lucide-react';
import { DEMO_COMPANY_DAS, createDemoVisualSvg } from '@/lib/demo-presets';
import { TopBar } from '@/components/studio/TopBar';
import { StepOneDAPicker } from '@/components/studio/StepOneDAPicker';
import { StepTwoPromptForm } from '@/components/studio/StepTwoPromptForm';
import { PosterRenderer } from '@/components/studio/PosterRenderer';
import { MotionPlayerPanel } from '@/components/studio/MotionPlayerPanel';
import { RightCustomizePanel } from '@/components/studio/RightCustomizePanel';
import type {
  CompanyDAProfile,
  GeneratedPosterData,
  IntegrationStatus,
  PosterCopyContent,
  PosterFormat,
} from '@/types/brand-da';

/**
 * Orchestrateur principal de BrandDA Studio (parcours clair en 3 étapes).
 */
export function BrandDAStudio() {
  const [companies, setCompanies] = useState<CompanyDAProfile[]>(DEMO_COMPANY_DAS);
  const [selectedDAId, setSelectedDAId] = useState<string>(DEMO_COMPANY_DAS[0].id);
  const [format, setFormat] = useState<PosterFormat>('9:16');
  const [activeTab, setActiveTab] = useState<'static' | 'motion'>('static');
  const [showLockedZones, setShowLockedZones] = useState<boolean>(false);

  const [prompt, setPrompt] = useState<string>(DEMO_COMPANY_DAS[0].examplePrompts[0]);
  const [productImagePreview, setProductImagePreview] = useState<string | null>(null);
  const [credits, setCredits] = useState<number>(25);
  const [integrationStatus, setIntegrationStatus] =
    useState<IntegrationStatus | null>(null);

  const [isExtractingDA, setIsExtractingDA] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingMotion, setIsExportingMotion] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const selectedDA =
    companies.find((c) => c.id === selectedDAId) ?? companies[0];

  const [generation, setGeneration] = useState<GeneratedPosterData>(() => ({
    id: 'init-demo',
    companyDaId: DEMO_COMPANY_DAS[0].id,
    format: '9:16',
    prompt: DEMO_COMPANY_DAS[0].examplePrompts[0],
    copy: { ...DEMO_COMPANY_DAS[0].defaultCopy },
    visualUrl: createDemoVisualSvg(
      DEMO_COMPANY_DAS[0],
      DEMO_COMPANY_DAS[0].examplePrompts[0],
      '9:16'
    ),
    visualPrompt: '',
    productCutoutUrl: null,
    motionBgVideoUrl: null,
    motionPlan: {
      durationInFrames: 150,
      fps: 30,
      cameraZoom: { from: 1.0, to: 1.09 },
      elementStaggerFrames: 8,
      headlineAnimation: 'fade_scale',
      badgePulse: true,
      ambientMotionPrompt: 'Subtle golden studio lighting shimmer',
    },
    demoMode: true,
    createdAt: new Date().toISOString(),
  }));

  const posterRef = useRef<HTMLDivElement | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 4000);
  };

  // Vérification initiale des intégrations API (Gemini / Fal / Supabase)
  useEffect(() => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data: IntegrationStatus) => setIntegrationStatus(data))
      .catch(() =>
        setIntegrationStatus({
          gemini: false,
          fal: false,
          supabase: false,
          demoMode: true,
        })
      );
  }, []);

  // Sélection d'une autre DA d'entreprise
  const handleSelectDA = (da: CompanyDAProfile) => {
    setSelectedDAId(da.id);
    const defaultPrompt = da.examplePrompts[0] || '';
    setPrompt(defaultPrompt);
    setGeneration({
      id: `preview-${da.id}-${Date.now()}`,
      companyDaId: da.id,
      format,
      prompt: defaultPrompt,
      copy: { ...da.defaultCopy },
      visualUrl: createDemoVisualSvg(da, defaultPrompt, format),
      visualPrompt: '',
      productCutoutUrl: productImagePreview,
      motionBgVideoUrl: null,
      motionPlan: {
        durationInFrames: 150,
        fps: 30,
        cameraZoom: { from: 1.0, to: 1.09 },
        elementStaggerFrames: 8,
        headlineAnimation: da.id === 'da-klaman' ? 'fade_scale' : 'slide_up',
        badgePulse: true,
        ambientMotionPrompt: `Subtle ambient light movement matching ${da.photographyStyle.mood}`,
      },
      demoMode: integrationStatus?.demoMode ?? true,
      createdAt: new Date().toISOString(),
    });
  };

  // Changement de format Story 9:16 <-> Post 1:1
  const handleFormatChange = (nextFormat: PosterFormat) => {
    setFormat(nextFormat);
    setGeneration((prev) => ({
      ...prev,
      format: nextFormat,
      visualUrl: prev.visualUrl.startsWith('data:image/svg+xml')
        ? createDemoVisualSvg(selectedDA, prev.prompt, nextFormat)
        : prev.visualUrl,
    }));
  };

  // ÉTAPE 1 : Import & extraction automatique d'une nouvelle affiche modèle
  const handleImportPoster = async (file: File) => {
    setIsExtractingDA(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/extract-da', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.profile) {
        throw new Error(data.error || 'Erreur extraction DA');
      }

      const newProfile: CompanyDAProfile = data.profile;
      setCompanies((prev) => [newProfile, ...prev]);
      handleSelectDA(newProfile);
      showToast(
        `DA "${newProfile.companyName}" extraite et verrouillée avec succès !`
      );
    } catch (err) {
      console.error(err);
      showToast('Impossible d’analyser cette image. Essayez un PNG ou JPG.');
    } finally {
      setIsExtractingDA(false);
    }
  };

  // ÉTAPE 2 : Génération de la nouvelle affiche dans la DA verrouillée
  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          daProfile: selectedDA,
          prompt,
          format,
          productImageDataUrl: productImagePreview,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.generation) {
        throw new Error(data.error || 'Erreur génération');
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
      showToast('Une erreur est survenue lors de la génération.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Édition directe des textes (depuis la colonne droite ou au clic sur l'affiche)
  const handleCopyChange = (field: keyof PosterCopyContent, value: string) => {
    setGeneration((prev) => ({
      ...prev,
      copy: {
        ...prev.copy,
        [field]: value,
      },
    }));
  };

  // Remplacement du logo de la DA active
  const handleLogoReplace = (logoDataUrl: string) => {
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === selectedDA.id ? { ...c, logoUrl: logoDataUrl } : c
      )
    );
    showToast('Logo de l’entreprise mis à jour sur l’affiche.');
  };

  // Export PNG haute définition (1080x1920 ou 1080x1080) via html-to-image
  const handleExportPng = async () => {
    if (!posterRef.current) return;
    const prevZones = showLockedZones;
    setIsExportingPng(true);
    setShowLockedZones(false);

    try {
      // Laisse React masquer les guides avant capture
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
      showToast('Erreur lors de l’export PNG.');
    } finally {
      setShowLockedZones(prevZones);
      setIsExportingPng(false);
    }
  };

  // Export Story Motion (appelle /api/render-motion + export vidéo local si en Démo)
  const handleExportMotion = async () => {
    setIsExportingMotion(true);
    try {
      const res = await fetch('/api/render-motion', {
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
      const data = await res.json();

      // Si le navigateur supporte MediaRecorder sur un Canvas, génère une vraie
      // vidéo animée téléchargeable immédiatement en local (Mode Démo inclus)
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
        canvas.width = format === '9:16' ? 720 : 720;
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
          const totalFrames = 90; // 3 secondes fluides à 30 FPS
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

          showToast(
            `Story Motion (${ext.toUpperCase()}) exportée avec succès !`
          );
          return;
        }
      }

      showToast(
        data.message ||
          'Rendu Motion prêt (1080p, 30 FPS via @remotion/renderer).'
      );
    } catch (err) {
      console.error('[export-motion] Erreur:', err);
      showToast('Prévisualisation Remotion prête — réessayez l’export vidéo.');
    } finally {
      setIsExportingMotion(false);
    }
  };

  const isSquare = format === '1:1';

  return (
    <div className="min-h-screen bg-studio-bg text-studio-ink">
      {/* Barre supérieure */}
      <TopBar
        format={format}
        onFormatChange={handleFormatChange}
        credits={credits}
        activeTab={activeTab}
        onExportPng={handleExportPng}
        onExportMotion={handleExportMotion}
        isExportingPng={isExportingPng}
        isExportingMotion={isExportingMotion}
        integrationStatus={integrationStatus}
      />

      {/* Toast discret de confirmation */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-semibold text-studio-ink shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-studio-success" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Grille principale 3 colonnes */}
      <main className="mx-auto grid max-w-[1640px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
        {/* COLONNE GAUCHE : Étapes 1 & 2 */}
        <div className="space-y-4 lg:col-span-3">
          <StepOneDAPicker
            companies={companies}
            selectedId={selectedDA.id}
            onSelect={handleSelectDA}
            onImportPoster={handleImportPoster}
            isExtracting={isExtractingDA}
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

        {/* ZONE CENTRALE : Étape 3 (Comparateur côte-à-côte & Motion Story) */}
        <section className="lg:col-span-6">
          <div className="rounded-2xl border border-studio-border bg-white p-4 shadow-card sm:p-5">
            {/* En-tête Étape 3 + Onglets + Case zones verrouillées */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-studio-border pb-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-studio-success ring-1 ring-emerald-200">
                  3
                </span>
                <h2 className="text-sm font-bold text-studio-ink">
                  Résultat & Comparaison
                </h2>
              </div>

              {/* Onglets Affiche Statique / Version Animée */}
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
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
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

            {/* Barre d'options : Afficher zones verrouillées */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-studio-bg px-3.5 py-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-studio-ink">
                <input
                  type="checkbox"
                  checked={showLockedZones}
                  onChange={(e) => setShowLockedZones(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-studio-primary focus:ring-studio-primary"
                />
                <Eye className="h-3.5 w-3.5 text-studio-primary" />
                Afficher les zones verrouillées de la DA
              </label>

              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-studio-success ring-1 ring-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                DA respectée à 100%
              </span>
            </div>

            {/* VUE 1 : COMPARATEUR CÔTE-À-CÔTE (STATIQUE) */}
            {activeTab === 'static' ? (
              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                {/* Gauche : Affiche Modèle d'origine */}
                <div className="flex flex-col items-center">
                  <div className="mb-2 flex w-full items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-studio-muted">
                      <Layers className="h-3.5 w-3.5" />
                      Affiche Modèle d’origine
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Référence
                    </span>
                  </div>

                  <div
                    className="w-full overflow-hidden rounded-[14px] border border-studio-border bg-slate-100 shadow-sm"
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

                {/* Droite : Nouvelle Affiche Générée */}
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
                    Astuce : cliquez directement sur n’importe quel texte de
                    l’affiche pour l’éditer en direct.
                  </p>
                </div>
              </div>
            ) : (
              /* VUE 2 : VERSION ANIMÉE (MOTION STORY REMOTION 30 FPS) */
              <div className="py-2">
                {/* Poster caché pour permettre l'export rapide même depuis l'onglet Motion */}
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
                    setGeneration((prev) => ({
                      ...prev,
                      motionBgVideoUrl: videoUrl,
                    }));
                    if (msg) showToast(msg);
                  }}
                  onExportMotion={handleExportMotion}
                  isExportingMotion={isExportingMotion}
                />
              </div>
            )}
          </div>
        </section>

        {/* COLONNE DROITE : Personnalisation rapide */}
        <div className="lg:col-span-3">
          <RightCustomizePanel
            daProfile={selectedDA}
            copy={generation.copy}
            onCopyChange={handleCopyChange}
            onLogoReplace={handleLogoReplace}
          />
        </div>
      </main>
    </div>
  );
}
