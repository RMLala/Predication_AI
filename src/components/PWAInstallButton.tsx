import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Hide when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const baseClass = compact
    ? 'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] text-[#1E3A5F] dark:text-[#9FC0EC] hover:bg-[#F1F4F8] dark:hover:bg-[#1B2431] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
    : 'inline-flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-lg border border-[#C7D5E8] dark:border-[#2D3E54] text-[#1E3A5F] dark:text-[#9FC0EC] hover:bg-[#1E3A5F]/5 dark:hover:bg-[#7DA3D6]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  if (isInstallable) {
    return (
      <button onClick={() => void install()} className={baseClass}>
        <Download className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span>Installer l’app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button onClick={() => setShowIOSGuide(true)} className={baseClass}>
          <Share className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span>Installer sur iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-xl bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="font-display text-lg font-medium text-[#14171A] dark:text-[#F0F4F8]">
                  Installer Chaire sur iPhone / iPad
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-[#525C68] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[#525C68] dark:text-[#A4B0BE] leading-relaxed list-decimal pl-5">
                <li>
                  Touchez le bouton <strong>Partager</strong> dans la barre de Safari.
                </li>
                <li>
                  Faites défiler et choisissez <strong>Sur l’écran d’accueil</strong>.
                </li>
                <li>
                  Validez avec <strong>Ajouter</strong> pour ouvrir Chaire en plein écran.
                </li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
