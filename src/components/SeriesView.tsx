import { useState } from 'react';
import { ArrowRight, Layers, Plus, Sparkles, Trash2, X } from 'lucide-react';
import {
  SERIES_STATUS_LABELS,
  type SeriesStatus,
  type Sermon,
  type SermonSeries,
} from '../types';

interface SeriesViewProps {
  series: SermonSeries[];
  sermons: Sermon[];
  onCreateSeries: (data: {
    title: string;
    description: string;
    scriptureScope: string;
    status: SeriesStatus;
  }) => Promise<void>;
  onUpdateSeries: (
    id: string,
    data: {
      title: string;
      description: string;
      scriptureScope: string;
      status: SeriesStatus;
    },
  ) => Promise<void>;
  onDeleteSeries: (id: string) => Promise<void>;
  onFilterBySeries: (seriesId: string) => void;
  onOpenAiSeriesPlanner: () => void;
  onToast: (message: string) => void;
}

export function SeriesView({
  series,
  sermons,
  onCreateSeries,
  onUpdateSeries,
  onDeleteSeries,
  onFilterBySeries,
  onOpenAiSeriesPlanner,
  onToast,
}: SeriesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SermonSeries | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scriptureScope, setScriptureScope] = useState('');
  const [status, setStatus] = useState<SeriesStatus>('en_cours');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setScriptureScope('');
    setStatus('en_cours');
    setModalOpen(true);
  };

  const openEdit = (item: SermonSeries) => {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description);
    setScriptureScope(item.scriptureScope);
    setStatus(item.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = { title, description, scriptureScope, status };
      if (editing) {
        await onUpdateSeries(editing.id, payload);
        onToast('Série mise à jour.');
      } else {
        await onCreateSeries(payload);
        onToast('Série créée.');
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E6EB] dark:border-[#232B36]">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8]">
            Séries de prédications
          </h1>
          <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1 tabular-nums">
            {series.length} {series.length <= 1 ? 'série' : 'séries'} · Planification expositive et
            thématique
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onOpenAiSeriesPlanner}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#1E3A5F] dark:text-[#9FC0EC] border border-[#C7D5E8] dark:border-[#2D3E54] hover:bg-[#1E3A5F]/5 dark:hover:bg-[#7DA3D6]/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Planifier avec l'IA
          </button>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nouvelle série
          </button>
        </div>
      </div>

      {series.length === 0 ? (
        <div className="mt-6 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-12 text-center">
          <Layers className="w-8 h-8 mx-auto text-[#717D8C] mb-3" />
          <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-2">
            Aucune série configurée
          </h2>
          <p className="text-sm text-[#525C68] dark:text-[#98A4B3] max-w-md mx-auto mb-6">
            Regroupez vos prédications par livre biblique ou par cycle saisonnier pour suivre votre
            progression au fil de l’année.
          </p>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Créer une série
          </button>
        </div>
      ) : (
        <div className="mt-6 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {series.map((item) => {
            const members = sermons.filter((s) => s.seriesId === item.id);
            const preachedCount = members.filter((s) => s.status === 'preche').length;
            const readyCount = members.filter((s) => s.status === 'pret').length;

            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <p className="text-xs text-[#525C68] dark:text-[#8E9AA8]">
                      {SERIES_STATUS_LABELS[item.status]}
                      {item.scriptureScope && ` · ${item.scriptureScope}`}
                    </p>
                    <button
                      onClick={async () => {
                        await onDeleteSeries(item.id);
                        onToast('Série supprimée.');
                      }}
                      className="text-[#717D8C] hover:text-[#B42318] dark:hover:text-[#F97066] transition-colors cursor-pointer"
                      aria-label="Supprimer cette série"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-2">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#525C68] dark:text-[#98A4B3] leading-relaxed line-clamp-3">
                    {item.description || 'Aucune description renseignée.'}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E2E6EB] dark:border-[#232B36]">
                  <p className="text-xs text-[#525C68] dark:text-[#8E9AA8] tabular-nums mb-4">
                    {members.length} {members.length <= 1 ? 'message' : 'messages'} · {readyCount}{' '}
                    prêt(s) · {preachedCount} prêché(s)
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      onClick={() => openEdit(item)}
                      className="text-xs font-medium text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] cursor-pointer"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => onFilterBySeries(item.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#9FC0EC] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Voir les prédications
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E2E6EB] dark:border-[#232B36]">
              <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
                {editing ? 'Modifier la série' : 'Nouvelle série'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#525C68] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Titre de la série
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Les paroles de la chambre haute"
                  className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Étendue biblique
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={scriptureScope}
                    onChange={(e) => setScriptureScope(e.target.value)}
                    placeholder="Ex. Jean 13–17"
                    className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Statut
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as SeriesStatus)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  >
                    {(Object.keys(SERIES_STATUS_LABELS) as SeriesStatus[]).map((k) => (
                      <option key={k} value={k}>
                        {SERIES_STATUS_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Description
                </label>
                <textarea
                  rows={4}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Cap théologique et pastoral de la série..."
                  className="w-full px-3 py-2 text-sm leading-relaxed bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E6EB] dark:border-[#232B36]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#525C68] dark:text-[#98A4B3] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
