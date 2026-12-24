import { useState } from 'react';
import { ArrowRight, BookOpen, Moon, Sun } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';
import { EDITORIAL_IMAGES } from '../types';

interface LandingPageProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string;
  darkMode: boolean;
  onToggleTheme: () => void;
}

const PREVIEW_SAMPLES = [
  {
    id: 'outline',
    label: 'Plan homilétique',
    ref: 'Jean 15.1-8',
    title: 'Demeurer pour porter du fruit',
    body: [
      'Idée maîtresse — La fécondité spirituelle ne naît pas de l’agitation, mais d’une communion persévérante avec le Christ.',
      '01. L’émondage comme promesse (v. 1-3) : ce que le vigneron taille prépare la récolte.',
      '02. Le verbe « menô » (v. 4-6) : habiter durablement plutôt que rendre visite.',
      '03. Le fruit qui manifeste la source (v. 7-8) : une vie paisible, sobre et hospitalière.',
    ],
  },
  {
    id: 'exegesis',
    label: 'Exégèse & langues',
    ref: 'Jean 14.27',
    title: 'Le shalôm offert à la veille de la croix',
    body: [
      'Contexte — Discours d’adieu dans la chambre haute, au seuil de Gethsémané.',
      'Terme clé — « Eirênê » (εἰρήνη) traduit ici l’hébreu « shalôm » : plénitude, intégrité et réconciliation.',
      'Vigilance — La paix promise n’est pas l’absence d’épreuve, mais l’ancrage intérieur dans la fidélité de Dieu.',
    ],
  },
  {
    id: 'pulpit',
    label: 'Mode Chaire',
    ref: 'Psaume 46.11',
    title: 'Lecture fluide et chronomètre discret',
    body: [
      'Typographie éditoriale agrandissable (16 px à 34 px) pour un confort immédiat au pupitre.',
      'Contraste jour / nuit indépendant pour les sanctuaires tamisés.',
      'Minuterie silencieuse avec repère visuel sobre avant la conclusion.',
    ],
  },
] as const;

export function LandingPage({
  onSignIn,
  signingIn,
  authError,
  darkMode,
  onToggleTheme,
}: LandingPageProps) {
  const [activePreview, setActivePreview] = useState<(typeof PREVIEW_SAMPLES)[number]['id']>('outline');
  const [heroImgError, setHeroImgError] = useState(false);
  const [chapelImgError, setChapelImgError] = useState(false);
  const [deskImgError, setDeskImgError] = useState(false);

  const preview = PREVIEW_SAMPLES.find((p) => p.id === activePreview) || PREVIEW_SAMPLES[0];

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0D1117] text-[#14171A] dark:text-[#E8EDF2]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F8F9FA]/92 dark:bg-[#0D1117]/92 backdrop-blur-md border-b border-[#E2E6EB] dark:border-[#232B36]">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#accueil"
            className="font-display text-xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8] whitespace-nowrap shrink-0"
          >
            Chaire
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525C68] dark:text-[#98A4B3]">
            <a
              href="#atelier"
              className="hover:text-[#14171A] dark:hover:text-[#F0F4F8] transition-colors whitespace-nowrap shrink-0"
            >
              L'atelier
            </a>
            <a
              href="#apercu"
              className="hover:text-[#14171A] dark:hover:text-[#F0F4F8] transition-colors whitespace-nowrap shrink-0"
            >
              Homilétique IA
            </a>
            <a
              href="#methode"
              className="hover:text-[#14171A] dark:hover:text-[#F0F4F8] transition-colors whitespace-nowrap shrink-0"
            >
              Méthode
            </a>
          </nav>

          <button
            onClick={onSignIn}
            disabled={signingIn}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] dark:hover:bg-[#93B4E0] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? 'Connexion...' : 'Entrer dans l’atelier'}
          </button>
        </div>
      </header>

      <main>
        {/* Split-Screen Editorial Hero */}
        <section id="accueil" className="max-w-[1280px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mb-5">
                  Atelier de prédication · Notes bibliques · Assistant homilétique
                </p>
                <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.85rem)] font-medium leading-[1.08] tracking-tight text-[#14171A] dark:text-[#F0F4F8] mb-6">
                  Préparez la Parole avec clarté, rigueur et silence.
                </h1>
                <p className="text-base lg:text-[17px] text-[#525C68] dark:text-[#A4B0BE] leading-[1.68] max-w-[54ch] mb-8">
                  Chaire réunit vos manuscrits de prédication, votre bibliothèque de notes
                  bibliques et un assistant IA homilétique dédié à l’exégèse, aux plans structurés
                  et à la préparation de chaire.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    onClick={onSignIn}
                    disabled={signingIn}
                    className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] dark:hover:bg-[#93B4E0] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                  >
                    <span>{signingIn ? 'Connexion en cours...' : 'Continuer avec Google'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#525C68] dark:text-[#A4B0BE] hover:text-[#14171A] dark:hover:text-[#F0F4F8] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    aria-label="Changer le thème"
                  >
                    {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    <span>{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
                  </button>
                  <PWAInstallButton />
                </div>

                {authError && (
                  <p className="mt-4 text-sm text-[#B42318] dark:text-[#F97066]">{authError}</p>
                )}
              </div>

              <div className="mt-10 pt-6 border-t border-[#E2E6EB] dark:border-[#232B36] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#525C68] dark:text-[#8E9AA8]">
                <span>Synchronisation cloud sécurisée</span>
                <span aria-hidden="true">·</span>
                <span>Six traductions francophones de référence</span>
                <span aria-hidden="true">·</span>
                <span>Mode pupitre plein écran</span>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-[#1D242E] min-h-[340px] lg:min-h-[480px] border border-[#E2E6EB] dark:border-[#232B36]">
              {!heroImgError ? (
                <img
                  src={EDITORIAL_IMAGES.heroScripture}
                  alt="Bible ouverte sur un pupitre en noyer avec stylo plume et carnet de prédication"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover lg:h-full"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1E3A5F] to-[#0D1117] text-white p-8 text-center">
                  <BookOpen className="w-10 h-10 mb-3 opacity-80" />
                  <p className="font-display text-xl">Chaire &amp; Écriture</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <p className="text-xs text-white/80 mb-1">Jean 15.4 · Préparation de chaire</p>
                <p className="font-display text-lg lg:text-xl leading-snug">
                  « Demeurez en moi, et je demeurerai en vous. »
                </p>
              </div>
            </div>
          </div>

          {/* Full-width quiet pillar strip below split */}
          <div className="mt-12 pt-8 border-t border-[#E2E6EB] dark:border-[#232B36] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-xl text-[#14171A] dark:text-[#F0F4F8] tabular-nums">
                01. Sermons
              </p>
              <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1">
                Manuscrits structurés avec temps de parole estimé
              </p>
            </div>
            <div>
              <p className="font-display text-xl text-[#14171A] dark:text-[#F0F4F8] tabular-nums">
                02. Notes bibliques
              </p>
              <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1">
                Exégèse, illustrations et citations prêtes à insérer
              </p>
            </div>
            <div>
              <p className="font-display text-xl text-[#14171A] dark:text-[#F0F4F8] tabular-nums">
                03. Assistant IA
              </p>
              <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1">
                Plans, mots grecs et hébreux, dialogues homilétiques
              </p>
            </div>
            <div>
              <p className="font-display text-xl text-[#14171A] dark:text-[#F0F4F8] tabular-nums">
                04. Mode Chaire
              </p>
              <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1">
                Affichage pupitre haute lisibilité et chronomètre
              </p>
            </div>
          </div>
        </section>

        {/* Interactive AI Homiletics Preview */}
        <section
          id="apercu"
          className="border-t border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921]"
        >
          <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs text-[#525C68] dark:text-[#8E9AA8] mb-3">
                Assistant homilétique intégré
              </p>
              <h2 className="font-display text-3xl lg:text-[34px] font-medium tracking-tight leading-tight text-[#14171A] dark:text-[#F0F4F8] mb-4">
                Un compagnon de préparation, fidèle au texte.
              </h2>
              <p className="text-[15px] text-[#525C68] dark:text-[#98A4B3] leading-relaxed mb-7">
                Que vous commenciez devant une page blanche ou que vous affiniez une transition la
                veille du culte, l’assistant IA structure vos idées sans jamais remplacer votre voix
                pastorale.
              </p>

              <div className="flex flex-wrap gap-1.5 p-1 bg-[#F1F3F5] dark:bg-[#0D1117] rounded-lg w-fit">
                {PREVIEW_SAMPLES.map((sample) => {
                  const active = sample.id === activePreview;
                  return (
                    <button
                      key={sample.id}
                      onClick={() => setActivePreview(sample.id)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#1E2632] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                          : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
                      }`}
                    >
                      {sample.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-7 lg:p-8">
              <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E2E6EB] dark:border-[#232B36]">
                <div>
                  <p className="text-xs font-mono text-[#525C68] dark:text-[#8E9AA8]">
                    {preview.ref} · LSG
                  </p>
                  <h3 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#F0F4F8] mt-1">
                    {preview.title}
                  </h3>
                </div>
                <span className="text-xs text-[#525C68] dark:text-[#8E9AA8] whitespace-nowrap shrink-0">
                  Aperçu
                </span>
              </div>

              <div className="space-y-4">
                {preview.body.map((line, idx) => (
                  <p
                    key={idx}
                    className="text-[15px] leading-relaxed text-[#272E36] dark:text-[#D5DCE4]"
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Visual Editorial Features */}
        <section id="atelier" className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20">
          <div className="grid md:grid-cols-2 gap-8 items-stretch">
            <article className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#E8ECEF] dark:bg-[#1B222C] overflow-hidden">
                {!chapelImgError ? (
                  <img
                    src={EDITORIAL_IMAGES.seriesChapel}
                    alt="Intérieur sobre et lumineux d'une chapelle contemporaine"
                    referrerPolicy="no-referrer"
                    onError={() => setChapelImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2B3E52] to-[#141921] text-white/70">
                    <span className="font-display text-lg">Séries de prédication</span>
                  </div>
                )}
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#525C68] dark:text-[#8E9AA8] mb-2">
                    Organisation annuelle · Progression
                  </p>
                  <h3 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-3">
                    Séries bibliques cohérentes
                  </h3>
                  <p className="text-[15px] text-[#525C68] dark:text-[#98A4B3] leading-relaxed">
                    Planifiez vos parcours sur plusieurs dimanches, suivez l’avancement de chaque
                    prédication et générez un plan de série complet en quelques secondes.
                  </p>
                </div>
              </div>
            </article>

            <article className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#E8ECEF] dark:bg-[#1B222C] overflow-hidden">
                {!deskImgError ? (
                  <img
                    src={EDITORIAL_IMAGES.studyDesk}
                    alt="Bureau d'étude avec ouvrages de référence, lunettes et carnet manuscrit"
                    referrerPolicy="no-referrer"
                    onError={() => setDeskImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#34404D] to-[#141921] text-white/70">
                    <span className="font-display text-lg">Notes bibliques</span>
                  </div>
                )}
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#525C68] dark:text-[#8E9AA8] mb-2">
                    Exégèse · Illustrations · Citations
                  </p>
                  <h3 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-3">
                    Une mémoire biblique vivante
                  </h3>
                  <p className="text-[15px] text-[#525C68] dark:text-[#98A4B3] leading-relaxed">
                    Conservez chaque intuition de lecture, citation patristique ou étude lexicale et
                    insérez-la directement dans votre manuscrit en un clic.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Quiet Editorial Method Section */}
        <section
          id="methode"
          className="border-t border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921]"
        >
          <div className="max-w-[1280px] mx-auto px-6 py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-3">
                Prêt à ouvrir votre atelier ?
              </h2>
              <p className="text-[15px] text-[#525C68] dark:text-[#98A4B3] leading-relaxed">
                Connectez-vous avec votre compte Google pour sauvegarder vos prédications, vos notes
                et vos séries dans votre espace privé.
              </p>
            </div>
            <button
              onClick={onSignIn}
              disabled={signingIn}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] dark:hover:bg-[#93B4E0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{signingIn ? 'Connexion...' : 'Ouvrir mon espace Chaire'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E6EB] dark:border-[#232B36] py-8 px-6">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#525C68] dark:text-[#8E9AA8]">
          <span>Chaire · Atelier de prédication &amp; notes bibliques</span>
          <span>Données privées synchronisées avec Firebase</span>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
}
