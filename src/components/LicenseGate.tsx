import { useState } from 'react';
import { Check, KeyRound, Loader2, LogOut, Moon, Sun } from 'lucide-react';
import {
  formatLicenseDate,
  redeemLicenseKey,
  startFreeTrial,
} from '../lib/licensing';
import { LICENSE_PLAN_LABELS, type UserLicense } from '../types';

interface LicenseGateProps {
  uid: string;
  userLabel: string;
  existingLicense: UserLicense | null;
  darkMode: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
  onLicenseActivated: (license: UserLicense) => void;
}

const PLANS = [
  {
    id: 'trial_7d',
    title: 'Essai gratuit',
    price: '0 €',
    cadence: 'pendant 7 jours',
    features: [
      'Accès complet aux sermons, notes et séries',
      'Assistant IA homilétique inclus',
      'Mode Chaire plein écran et chronomètre',
      'Une activation par compte Google',
    ],
  },
  {
    id: 'monthly',
    title: 'Mensuel',
    price: '9 €',
    cadence: 'par mois · 30 jours',
    features: [
      'Tout ce qui est inclus dans l’essai',
      'Synchronisation cloud privée continue',
      'Mises à jour et nouveaux outils inclus',
      'Activation instantanée par clé',
    ],
  },
  {
    id: 'annual',
    title: 'Annuel',
    price: '79 €',
    cadence: 'par an · 365 jours',
    recommended: true,
    features: [
      'Équivalent à 2 mois offerts',
      'Accès illimité aux outils d’IA homilétiques',
      'Support prioritaire pour votre église',
      'Activation instantanée par clé',
    ],
  },
  {
    id: 'lifetime',
    title: 'À vie',
    price: '199 €',
    cadence: 'paiement unique',
    features: [
      'Accès permanent sans renouvellement',
      'Toutes les évolutions futures de Chaire',
      'Sauvegarde cloud sécurisée durable',
      'Activation définitive par clé',
    ],
  },
] as const;

export function LicenseGate({
  uid,
  userLabel,
  existingLicense,
  darkMode,
  onToggleTheme,
  onSignOut,
  onLicenseActivated,
}: LicenseGateProps) {
  const [keyInput, setKeyInput] = useState('');
  const [busyTrial, setBusyTrial] = useState(false);
  const [busyKey, setBusyKey] = useState(false);
  const [error, setError] = useState('');

  const trialExpired = existingLicense?.plan === 'trial_7d';
  const isRevoked = existingLicense?.status === 'revoked';

  const handleStartTrial = async () => {
    setError('');
    setBusyTrial(true);
    try {
      const lic = await startFreeTrial(uid, userLabel);
      onLicenseActivated(lic);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'activer l'essai gratuit pour le moment.",
      );
    } finally {
      setBusyTrial(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setError('');
    setBusyKey(true);
    try {
      const lic = await redeemLicenseKey(uid, userLabel, keyInput);
      onLicenseActivated(lic);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation impossible.');
    } finally {
      setBusyKey(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0D1117] text-[#14171A] dark:text-[#E8EDF2]">
      <header className="border-b border-[#E2E6EB] dark:border-[#232B36] bg-[#F8F9FA] dark:bg-[#0D1117]">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <span className="font-display text-xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8] whitespace-nowrap shrink-0">
            Chaire
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] text-[#525C68] dark:text-[#98A4B3] cursor-pointer"
              aria-label="Changer de thème"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs text-[#525C68] dark:text-[#8E9AA8] mb-3">
            Licence d’utilisation · {userLabel}
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8] mb-3">
            {isRevoked
              ? 'Votre licence a été suspendue'
              : existingLicense
                ? `Votre accès ${LICENSE_PLAN_LABELS[existingLicense.plan].toLowerCase()} est arrivé à échéance`
                : 'Activez votre accès à Chaire'}
          </h1>
          <p className="text-[15px] text-[#525C68] dark:text-[#98A4B3] leading-relaxed">
            {isRevoked
              ? 'Saisissez une nouvelle clé de licence ou contactez l’administrateur pour rétablir votre accès.'
              : existingLicense
                ? `Date d’expiration : ${formatLicenseDate(existingLicense.expiresAt)}. Vos prédications et notes restent précieusement conservées ; activez une clé pour reprendre immédiatement.`
                : 'Commencez librement avec un essai gratuit de 7 jours sans carte bancaire, ou activez dès maintenant une clé Mensuelle, Annuelle ou À vie.'}
          </p>
        </div>

        {error && (
          <div className="mb-8 p-4 rounded-xl bg-[#FEF3F2] dark:bg-[#2C1616] border border-[#FECDCA] dark:border-[#5C2626] text-sm text-[#B42318] dark:text-[#F97066]">
            {error}
          </div>
        )}

        {/* Pricing Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
          {PLANS.map((plan) => {
            const isTrial = plan.id === 'trial_7d';
            const trialDisabled = isTrial && Boolean(existingLicense);
            const recommended = 'recommended' in plan && plan.recommended;
            return (
              <div
                key={plan.id}
                className={`rounded-xl p-6 flex flex-col justify-between bg-white dark:bg-[#141921] border ${
                  recommended
                    ? 'border-[#1E3A5F] dark:border-[#7DA3D6]'
                    : 'border-[#E2E6EB] dark:border-[#232B36]'
                }`}
              >
                <div>
                  <p className="text-xs text-[#525C68] dark:text-[#8E9AA8] mb-2">
                    {recommended ? 'Formule recommandée' : 'Accès complet'}
                  </p>
                  <h2 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
                    {plan.title}
                  </h2>
                  <p className="mt-3 flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-medium tabular-nums text-[#14171A] dark:text-[#F0F4F8]">
                      {plan.price}
                    </span>
                    <span className="text-xs text-[#525C68] dark:text-[#8E9AA8]">
                      {plan.cadence}
                    </span>
                  </p>

                  <ul className="mt-5 pt-5 border-t border-[#E2E6EB] dark:border-[#232B36] space-y-2.5">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#414B57] dark:text-[#B3BECB]"
                      >
                        <Check className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#7DA3D6] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isTrial ? (
                  <button
                    onClick={() => void handleStartTrial()}
                    disabled={busyTrial || trialDisabled}
                    className="mt-6 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {busyTrial && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {trialExpired || existingLicense
                      ? 'Essai déjà utilisé'
                      : 'Démarrer 7 jours gratuits'}
                  </button>
                ) : (
                  <a
                    href="#activer-cle"
                    className="mt-6 w-full inline-flex items-center justify-center py-2.5 px-4 text-xs font-medium text-[#14171A] dark:text-[#E8EDF2] border border-[#E2E6EB] dark:border-[#232B36] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2430] rounded-lg transition-colors"
                  >
                    Activer par clé
                  </a>
                )}
              </div>
            );
          })}
        </div>

        {/* Key Redemption Card */}
        <section
          id="activer-cle"
          className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="max-w-lg">
            <h3 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#1E3A5F] dark:text-[#7DA3D6]" />
              Activer une clé de licence payante
            </h3>
            <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1.5 leading-relaxed">
              Après votre règlement auprès de l’éditeur, saisissez la clé reçue (format{' '}
              <span className="font-mono text-xs">CHAIRE-A-XXXX-XXXX</span>) pour débloquer
              instantanément votre formule.
            </p>
          </div>

          <form
            onSubmit={handleRedeem}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto"
          >
            <input
              type="text"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
              placeholder="CHAIRE-A-XXXX-XXXX"
              maxLength={64}
              className="sm:w-64 px-4 py-2.5 text-sm font-mono uppercase bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
            />
            <button
              type="submit"
              disabled={busyKey || !keyInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              {busyKey && <Loader2 className="w-4 h-4 animate-spin" />}
              Activer
            </button>
          </form>
        </section>

        <p className="mt-6 text-xs text-[#525C68] dark:text-[#8E9AA8]">
          Identifiant de votre compte (à communiquer pour une attribution manuelle) :{' '}
          <span className="font-mono select-all">{uid}</span>
        </p>
      </main>
    </div>
  );
}
