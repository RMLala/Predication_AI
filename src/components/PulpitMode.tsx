import { useEffect, useState } from 'react';
import {
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  StickyNote,
  Sun,
  X,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import type { Sermon } from '../types';

interface PulpitModeProps {
  sermon: Sermon;
  onClose: () => void;
}

function formatClock(totalSeconds: number): string {
  const abs = Math.abs(totalSeconds);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  const prefix = totalSeconds < 0 ? '-' : '';
  return `${prefix}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PulpitMode({ sermon, onClose }: PulpitModeProps) {
  const targetSeconds = Math.max(5, sermon.estimatedMinutes || 30) * 60;
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [fontSize, setFontSize] = useState(22);
  const [pulpitDark, setPulpitDark] = useState(true);
  const [showNotes, setShowNotes] = useState(Boolean(sermon.pulpitNotes.trim()));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
        e.preventDefault();
        setRunning((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const remaining = targetSeconds - elapsed;
  const progressPct = Math.min(100, (elapsed / targetSeconds) * 100);
  const isWarning = remaining <= 300 && remaining > 0;
  const isOver = remaining <= 0;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col transition-colors ${
        pulpitDark ? 'dark bg-[#0A0E14] text-[#ECEFF4]' : 'bg-[#FAFAF9] text-[#14171A]'
      }`}
    >
      {/* Top Pulpit Toolbar */}
      <header
        className={`flex items-center justify-between gap-4 px-5 h-16 border-b shrink-0 ${
          pulpitDark
            ? 'border-[#1E2633] bg-[#0A0E14]/95'
            : 'border-[#E2E6EB] bg-[#FAFAF9]/95'
        }`}
      >
        <div className="min-w-0 flex items-center gap-3">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E6EB] dark:border-[#253041] hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Quitter
          </button>
          <span className="hidden sm:inline text-sm text-[#525C68] dark:text-[#98A4B3] truncate max-w-[260px]">
            {sermon.scriptureRef || sermon.title}
          </span>
        </div>

        {/* Live Preaching Timer */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`font-mono text-lg font-medium tabular-nums px-2.5 py-1 rounded-md ${
              isOver
                ? 'text-[#D92D20] dark:text-[#F97066] bg-[#D92D20]/10'
                : isWarning
                  ? 'text-[#B45309] dark:text-[#FBBF24] bg-[#D97706]/10'
                  : 'text-[#14171A] dark:text-[#ECEFF4]'
            }`}
            title="Temps restant"
          >
            {formatClock(remaining)}
          </span>
          <button
            onClick={() => setRunning((prev) => !prev)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E6EB] dark:border-[#253041] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            aria-label={running ? 'Mettre en pause' : 'Démarrer le chronomètre'}
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setElapsed(0);
            }}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E6EB] dark:border-[#253041] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Réinitialiser le chronomètre"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Display Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center border border-[#E2E6EB] dark:border-[#253041] rounded-lg">
            <button
              onClick={() => setFontSize((s) => Math.max(16, s - 2))}
              className="w-8 h-8 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              aria-label="Réduire la taille du texte"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono tabular-nums px-1.5">{fontSize}</span>
            <button
              onClick={() => setFontSize((s) => Math.min(34, s + 2))}
              className="w-8 h-8 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              aria-label="Agrandir la taille du texte"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {sermon.pulpitNotes.trim() && (
            <button
              onClick={() => setShowNotes((v) => !v)}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer ${
                showNotes
                  ? 'border-[#1E3A5F] bg-[#1E3A5F]/10 text-[#1E3A5F] dark:border-[#7DA3D6] dark:bg-[#7DA3D6]/15 dark:text-[#7DA3D6]'
                  : 'border-[#E2E6EB] dark:border-[#253041] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
              aria-label="Afficher ou masquer les notes de chaire"
            >
              <StickyNote className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setPulpitDark((v) => !v)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E6EB] dark:border-[#253041] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Basculer contraste pupitre"
          >
            {pulpitDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Subtle Progress Bar */}
      <div className="h-[2px] w-full bg-black/5 dark:bg-white/5 shrink-0">
        <div
          className={`h-full transition-all duration-500 ${
            isOver
              ? 'bg-[#D92D20] dark:bg-[#F97066]'
              : isWarning
                ? 'bg-[#D97706] dark:bg-[#FBBF24]'
                : 'bg-[#1E3A5F] dark:bg-[#7DA3D6]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Manuscript Viewport */}
      <main className="flex-1 overflow-y-auto px-6 py-12 lg:py-16">
        <div className="max-w-[780px] mx-auto pb-28">
          <p className="text-sm font-mono text-[#525C68] dark:text-[#8E9AA8] mb-3">
            {sermon.scriptureRef || 'Prédication'} · Durée prévue {sermon.estimatedMinutes} min
            {isOver && ' · Temps écoulé'}
          </p>
          <h1 className="font-display text-4xl lg:text-5xl font-medium leading-[1.12] tracking-tight mb-6">
            {sermon.title}
          </h1>

          {showNotes && sermon.pulpitNotes.trim() && (
            <div className="mb-10 p-5 rounded-xl bg-[#F1F4F8] dark:bg-[#141C27] border border-[#DCE3EC] dark:border-[#263244]">
              <p className="text-xs font-medium text-[#1E3A5F] dark:text-[#9FC0EC] mb-1.5">
                Repères de chaire
              </p>
              <p className="text-sm leading-relaxed text-[#2D3748] dark:text-[#CBD5E1] whitespace-pre-wrap">
                {sermon.pulpitNotes}
              </p>
            </div>
          )}

          <MarkdownRenderer
            content={sermon.content || '_Aucun texte saisi pour cette prédication._'}
            pulpitScale={fontSize}
          />
        </div>
      </main>
    </div>
  );
}
