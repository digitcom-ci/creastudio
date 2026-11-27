'use client';

import React, { useState } from 'react';
import { Player } from '@remotion/player';
import { Film, Loader2, Sparkles, Download, CheckCircle2 } from 'lucide-react';
import {
  DAStoryComposition,
  type DAStoryCompositionProps,
} from '@/remotion/DAStoryComposition';
import type {
  CompanyDAProfile,
  MotionTimelinePlan,
  PosterCopyContent,
  PosterFormat,
} from '@/types/brand-da';

interface MotionPlayerPanelProps {
  daProfile: CompanyDAProfile;
  copy: PosterCopyContent;
  visualUrl: string;
  productCutoutUrl?: string | null;
  motionBgVideoUrl?: string | null;
  motionPlan: MotionTimelinePlan;
  format: PosterFormat;
  onMotionBgGenerated: (videoUrl: string | null, infoMessage: string) => void;
  onExportMotion: () => Promise<void>;
  isExportingMotion: boolean;
}

/**
 * Lecteur Remotion temps réel 30 FPS pour prévisualiser la Story Motion Design
 * dans le navigateur, déclencher l'animation IA Wan I2V et lancer l'export MP4.
 */
export function MotionPlayerPanel({
  daProfile,
  copy,
  visualUrl,
  productCutoutUrl,
  motionBgVideoUrl,
  motionPlan,
  format,
  onMotionBgGenerated,
  onExportMotion,
  isExportingMotion,
}: MotionPlayerPanelProps) {
  const [isAnimatingBg, setIsAnimatingBg] = useState(false);
  const [bgStatusMessage, setBgStatusMessage] = useState<string | null>(null);

  const isSquare = format === '1:1';
  const compositionWidth = 1080;
  const compositionHeight = isSquare ? 1080 : 1920;

  const inputProps: DAStoryCompositionProps = {
    daProfile,
    copy,
    visualUrl,
    productCutoutUrl,
    motionBgVideoUrl,
    motionPlan,
    format,
  };

  const handleAnimateBackground = async () => {
    setIsAnimatingBg(true);
    setBgStatusMessage(null);
    try {
      const res = await fetch('/api/animate-bg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: visualUrl,
          motionPrompt: motionPlan.ambientMotionPrompt,
          format,
        }),
      });
      const data = await res.json();
      setBgStatusMessage(data.message || 'Arrière-plan animé prêt.');
      onMotionBgGenerated(data.videoUrl ?? null, data.message || '');
    } catch {
      setBgStatusMessage(
        'Animation caméra 30 FPS active dans le lecteur Remotion.'
      );
    } finally {
      setIsAnimatingBg(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="w-full overflow-hidden rounded-[14px] border border-studio-border bg-slate-900 shadow-poster"
        style={{
          maxWidth: isSquare ? '400px' : '320px',
          aspectRatio: isSquare ? '1 / 1' : '9 / 16',
        }}
      >
        <Player
          component={DAStoryComposition}
          inputProps={inputProps}
          durationInFrames={motionPlan.durationInFrames || 150}
          compositionWidth={compositionWidth}
          compositionHeight={compositionHeight}
          fps={motionPlan.fps || 30}
          controls
          loop
          autoPlay
          style={{
            width: '100%',
            height: '100%',
          }}
        />
      </div>

      {/* Actions Motion Design */}
      <div className="flex w-full max-w-[400px] flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleAnimateBackground}
          disabled={isAnimatingBg}
          className="inline-flex items-center gap-1.5 rounded-lg border border-studio-border bg-white px-3 py-2 text-xs font-semibold text-studio-ink shadow-sm transition hover:border-studio-primary hover:text-studio-primary disabled:opacity-60"
        >
          {isAnimatingBg ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-studio-primary" />
          )}
          Animer l’arrière-plan (Wan I2V)
        </button>

        <button
          type="button"
          onClick={onExportMotion}
          disabled={isExportingMotion}
          className="inline-flex items-center gap-1.5 rounded-lg bg-studio-primary px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-studio-primaryHover disabled:opacity-60"
        >
          {isExportingMotion ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          Exporter Story MP4 (1080p)
        </button>
      </div>

      {bgStatusMessage && (
        <div className="flex max-w-[420px] items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {motionBgVideoUrl ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-studio-success" />
          ) : (
            <Film className="h-4 w-4 shrink-0 text-studio-success" />
          )}
          <span>{bgStatusMessage}</span>
        </div>
      )}
    </div>
  );
}
