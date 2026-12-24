import { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Loader2, Plus, RefreshCw } from 'lucide-react';
import {
  adminCreateLicenseKey,
  adminLoadAllLicenses,
  adminLoadLicenseKeys,
  adminSetUserLicense,
  adminUpdateKeyStatus,
  formatLicenseDate,
  isLicenseCurrentlyActive,
} from '../lib/licensing';
import {
  LICENSE_KEY_STATUS_LABELS,
  LICENSE_PLAN_LABELS,
  type LicenseKey,
  type LicensePlan,
  type LicenseStatus,
  type PaidLicensePlan,
  type UserLicense,
} from '../types';

interface LicenseAdminViewProps {
  adminUid: string;
  onToast: (message: string) => void;
}

export function LicenseAdminView({ adminUid, onToast }: LicenseAdminViewProps) {
  const [keys, setKeys] = useState<LicenseKey[]>([]);
  const [licenses, setLicenses] = useState<UserLicense[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Create key form
  const [newPlan, setNewPlan] = useState<PaidLicensePlan>('annual');
  const [buyerLabel, setBuyerLabel] = useState('');
  const [creatingKey, setCreatingKey] = useState(false);

  // Manual license grant form
  const [targetUid, setTargetUid] = useState('');
  const [grantPlan, setGrantPlan] = useState<LicensePlan>('annual');
  const [grantStatus, setGrantStatus] = useState<LicenseStatus>('active');
  const [grantLabel, setGrantLabel] = useState('');
  const [granting, setGranting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [k, l] = await Promise.all([adminLoadLicenseKeys(), adminLoadAllLicenses()]);
      setKeys(k);
      setLicenses(l);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingKey(true);
    try {
      const created = await adminCreateLicenseKey(adminUid, newPlan, buyerLabel);
      setKeys((prev) => [created, ...prev]);
      setBuyerLabel('');
      await navigator.clipboard.writeText(created.code).catch(() => {});
      setCopiedCode(created.code);
      onToast(`Clé créée et copiée : ${created.code}`);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } finally {
      setCreatingKey(false);
    }
  };

  const handleToggleKey = async (item: LicenseKey) => {
    const nextStatus = item.status === 'revoked' ? 'available' : 'revoked';
    await adminUpdateKeyStatus(item.code, nextStatus);
    setKeys((prev) =>
      prev.map((k) => (k.code === item.code ? { ...k, status: nextStatus } : k)),
    );
    onToast(nextStatus === 'revoked' ? 'Clé révoquée.' : 'Clé réactivée.');
  };

  const handleGrantLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUid.trim()) return;
    setGranting(true);
    try {
      await adminSetUserLicense(targetUid, grantPlan, grantStatus, grantLabel);
      await loadAll();
      setTargetUid('');
      setGrantLabel('');
      onToast('Licence utilisateur enregistrée.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setGranting(false);
    }
  };

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    onToast('Clé copiée.');
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  const activeCount = licenses.filter(isLicenseCurrentlyActive).length;
  const availableKeysCount = keys.filter((k) => k.status === 'available').length;

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E6EB] dark:border-[#232B36]">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8]">
            Gestion des licences
          </h1>
          <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1 tabular-nums">
            {activeCount} licence(s) active(s) · {availableKeysCount} clé(s) disponible(s) ·
            Essai 7j, mensuel, annuel et à vie
          </p>
        </div>

        <button
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] hover:bg-[#F8F9FA] dark:hover:bg-[#1B2330] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </button>
      </div>

      {/* Creation Panels */}
      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleGenerateKey}
          className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#1E3A5F] dark:text-[#7DA3D6]" />
            Générer une clé d’activation
          </h2>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                Formule
              </label>
              <select
                value={newPlan}
                onChange={(e) => setNewPlan(e.target.value as PaidLicensePlan)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              >
                <option value="monthly">Mensuel (30 jours)</option>
                <option value="annual">Annuel (365 jours)</option>
                <option value="lifetime">À vie (illimité)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                Acheteur / note (optionnel)
              </label>
              <input
                type="text"
                maxLength={140}
                value={buyerLabel}
                onChange={(e) => setBuyerLabel(e.target.value)}
                placeholder="Ex. Pasteur Marc — Lyon"
                className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creatingKey}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg disabled:opacity-60 cursor-pointer"
          >
            {creatingKey ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Créer et copier la clé
          </button>
        </form>

        <form
          onSubmit={handleGrantLicense}
          className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
            Attribuer / prolonger par UID
          </h2>

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={targetUid}
              onChange={(e) => setTargetUid(e.target.value)}
              placeholder="UID utilisateur"
              className="px-3 py-2 text-sm font-mono bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
            />
            <input
              type="text"
              maxLength={120}
              value={grantLabel}
              onChange={(e) => setGrantLabel(e.target.value)}
              placeholder="Nom ou église"
              className="px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={grantPlan}
              onChange={(e) => setGrantPlan(e.target.value as LicensePlan)}
              className="px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
            >
              {(Object.keys(LICENSE_PLAN_LABELS) as LicensePlan[]).map((k) => (
                <option key={k} value={k}>
                  {LICENSE_PLAN_LABELS[k]}
                </option>
              ))}
            </select>
            <select
              value={grantStatus}
              onChange={(e) => setGrantStatus(e.target.value as LicenseStatus)}
              className="px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="revoked">Révoquée</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={granting || !targetUid.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#14171A] dark:text-[#E8EDF2] border border-[#E2E6EB] dark:border-[#232B36] hover:bg-[#F8F9FA] dark:hover:bg-[#1C2430] rounded-lg disabled:opacity-50 cursor-pointer"
          >
            {granting && <Loader2 className="w-4 h-4 animate-spin" />}
            Enregistrer la licence
          </button>
        </form>
      </div>

      {/* Keys Table */}
      <section className="mt-8 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E6EB] dark:border-[#232B36]">
          <h3 className="font-display text-lg font-medium text-[#14171A] dark:text-[#F0F4F8]">
            Clés d’activation ({keys.length})
          </h3>
        </div>
        {keys.length === 0 ? (
          <p className="p-6 text-sm text-[#525C68] dark:text-[#98A4B3]">
            Aucune clé générée pour le moment.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#525C68] dark:text-[#8E9AA8] border-b border-[#E2E6EB] dark:border-[#232B36]">
                <tr>
                  <th className="px-6 py-3 font-medium">Clé</th>
                  <th className="px-4 py-3 font-medium">Formule</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 font-medium">Note</th>
                  <th className="px-6 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EB] dark:divide-[#232B36]">
                {keys.map((item) => (
                  <tr key={item.code} className="hover:bg-[#F8FAFC] dark:hover:bg-[#18202A]">
                    <td className="px-6 py-3 font-mono text-xs whitespace-nowrap">{item.code}</td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {LICENSE_PLAN_LABELS[item.plan]}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-[#525C68] dark:text-[#98A4B3]">
                      {LICENSE_KEY_STATUS_LABELS[item.status]}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#525C68] dark:text-[#98A4B3]">
                      {item.buyerLabel || (item.redeemedBy ? `UID : ${item.redeemedBy.slice(0, 10)}…` : '—')}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        onClick={() => void copyCode(item.code)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-[#9FC0EC] hover:underline cursor-pointer"
                      >
                        {copiedCode === item.code ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Copier
                      </button>
                      {item.status !== 'redeemed' && (
                        <button
                          onClick={() => void handleToggleKey(item)}
                          className="text-xs text-[#525C68] hover:text-[#B42318] dark:hover:text-[#F97066] cursor-pointer"
                        >
                          {item.status === 'revoked' ? 'Réactiver' : 'Révoquer'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active User Licenses Table */}
      <section className="mt-6 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E6EB] dark:border-[#232B36]">
          <h3 className="font-display text-lg font-medium text-[#14171A] dark:text-[#F0F4F8]">
            Licences utilisateurs ({licenses.length})
          </h3>
        </div>
        {licenses.length === 0 ? (
          <p className="p-6 text-sm text-[#525C68] dark:text-[#98A4B3]">
            Aucun compte licencié enregistré.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#525C68] dark:text-[#8E9AA8] border-b border-[#E2E6EB] dark:border-[#232B36]">
                <tr>
                  <th className="px-6 py-3 font-medium">Utilisateur</th>
                  <th className="px-4 py-3 font-medium">Formule</th>
                  <th className="px-4 py-3 font-medium">État</th>
                  <th className="px-6 py-3 font-medium">Expiration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EB] dark:divide-[#232B36]">
                {licenses.map((lic) => {
                  const active = isLicenseCurrentlyActive(lic);
                  return (
                    <tr key={lic.ownerId} className="hover:bg-[#F8FAFC] dark:hover:bg-[#18202A]">
                      <td className="px-6 py-3">
                        <p className="text-xs font-medium text-[#14171A] dark:text-[#F0F4F8]">
                          {lic.holderLabel || 'Prédicateur'}
                        </p>
                        <p className="text-[11px] font-mono text-[#717D8C]">{lic.ownerId}</p>
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {LICENSE_PLAN_LABELS[lic.plan]}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-[#525C68] dark:text-[#98A4B3]">
                        {lic.status === 'revoked' ? 'Révoquée' : active ? 'Active' : 'Expirée'}
                      </td>
                      <td className="px-6 py-3 text-xs tabular-nums whitespace-nowrap">
                        {formatLicenseDate(lic.expiresAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
