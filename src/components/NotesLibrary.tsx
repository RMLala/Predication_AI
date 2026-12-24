import { useMemo, useState } from 'react';
import {
  BookMarked,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { runAiTool } from '../lib/ai';
import { formatRelativeDate } from '../lib/firebase';
import {
  NOTE_CATEGORY_LABELS,
  type BibleTranslation,
  type BiblicalNote,
  type NoteCategory,
  type Sermon,
} from '../types';

interface NotesLibraryProps {
  notes: BiblicalNote[];
  sermons: Sermon[];
  translation: BibleTranslation;
  onCreateNote: (data: {
    title: string;
    scriptureRef: string;
    category: NoteCategory;
    content: string;
    source: string;
    sermonId: string;
    tags: string[];
  }) => Promise<void>;
  onUpdateNote: (
    id: string,
    data: {
      title: string;
      scriptureRef: string;
      category: NoteCategory;
      content: string;
      source: string;
      sermonId: string;
      tags: string[];
    },
  ) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  onToast: (message: string) => void;
}

const CATEGORIES: Array<{ id: NoteCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'exegese', label: 'Exégèse' },
  { id: 'illustration', label: 'Illustrations' },
  { id: 'citation', label: 'Citations' },
  { id: 'reflexion', label: 'Réflexions' },
  { id: 'theme', label: 'Thèmes' },
];

export function NotesLibrary({
  notes,
  sermons,
  translation,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onToast,
}: NotesLibraryProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<NoteCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<BiblicalNote | null>(null);

  // Modal form state
  const [title, setTitle] = useState('');
  const [scriptureRef, setScriptureRef] = useState('');
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('exegese');
  const [content, setContent] = useState('');
  const [source, setSource] = useState('');
  const [sermonId, setSermonId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [enriching, setEnriching] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (category !== 'all' && n.category !== category) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.scriptureRef.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.source.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [notes, search, category]);

  const activeNote =
    filtered.find((n) => n.id === selectedId) || notes.find((n) => n.id === selectedId) || null;

  const openNew = () => {
    setEditingNote(null);
    setTitle('');
    setScriptureRef('');
    setNoteCategory('exegese');
    setContent('');
    setSource('');
    setSermonId('');
    setTagsInput('');
    setIsModalOpen(true);
  };

  const openEdit = (note: BiblicalNote) => {
    setEditingNote(note);
    setTitle(note.title);
    setScriptureRef(note.scriptureRef);
    setNoteCategory(note.category);
    setContent(note.content);
    setSource(note.source);
    setSermonId(note.sermonId);
    setTagsInput(note.tags.join(', '));
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        scriptureRef: scriptureRef.trim(),
        category: noteCategory,
        content,
        source: source.trim(),
        sermonId,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 8),
      };
      if (editingNote) {
        await onUpdateNote(editingNote.id, payload);
        onToast('Note mise à jour.');
      } else {
        await onCreateNote(payload);
        onToast('Note biblique enregistrée.');
      }
      setIsModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleEnrich = async (note: BiblicalNote) => {
    setEnriching(true);
    try {
      const enriched = await runAiTool({
        tool: 'enrich_note',
        title: note.title,
        scriptureRef: note.scriptureRef,
        content: note.content,
        translation,
      });
      const merged = `${note.content.trim()}\n\n---\n\n${enriched}`;
      await onUpdateNote(note.id, {
        title: note.title,
        scriptureRef: note.scriptureRef,
        category: note.category,
        content: merged,
        source: note.source,
        sermonId: note.sermonId,
        tags: note.tags,
      });
      onToast("Note enrichie avec l'assistant IA.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Erreur lors de l'enrichissement IA.");
    } finally {
      setEnriching(false);
    }
  };

  const sermonMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sermons) map.set(s.id, s.title);
    return map;
  }, [sermons]);

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E6EB] dark:border-[#232B36]">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8]">
            Notes bibliques
          </h1>
          <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1 tabular-nums">
            {notes.length} {notes.length <= 1 ? 'fiche enregistrée' : 'fiches enregistrées'} ·
            Exégèse, illustrations et citations
          </p>
        </div>

        <button
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] dark:hover:bg-[#93B4E0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouvelle note
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-5">
        <div className="flex items-center gap-1 p-1 bg-[#EEF1F4] dark:bg-[#141921] rounded-lg overflow-x-auto max-w-full">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat.id
                  ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                  : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#717D8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un verset, mot-clé..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg text-[#14171A] dark:text-[#E8EDF2] placeholder:text-[#86919E] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
          />
        </div>
      </div>

      {/* Main Content */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-12 text-center">
          <BookMarked className="w-8 h-8 mx-auto text-[#717D8C] mb-3" />
          <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-2">
            {notes.length === 0 ? 'Aucune note biblique' : 'Aucun résultat'}
          </h2>
          <p className="text-sm text-[#525C68] dark:text-[#98A4B3] max-w-md mx-auto mb-6">
            {notes.length === 0
              ? 'Archivez ici vos études lexicales, illustrations de terrain, citations et pistes d’exégèse pour les réutiliser dans vos sermons.'
              : 'Aucune fiche ne correspond à votre recherche ou à cette catégorie.'}
          </p>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Créer une première note
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Notes List */}
          <div className="lg:col-span-5 divide-y divide-[#E2E6EB] dark:divide-[#232B36] bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl overflow-hidden">
            {filtered.map((note) => {
              const selected = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  onClick={() => setSelectedId(note.id)}
                  className={`w-full text-left p-5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#F0F4F9] dark:bg-[#1B2431]'
                      : 'hover:bg-[#F8F9FA] dark:hover:bg-[#181F2A]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs text-[#525C68] dark:text-[#8E9AA8] mb-1.5">
                    <span>{NOTE_CATEGORY_LABELS[note.category]}</span>
                    {note.scriptureRef && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{note.scriptureRef}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-medium text-[#14171A] dark:text-[#F0F4F8] line-clamp-1">
                    {note.title}
                  </h3>
                  <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1 line-clamp-2 leading-relaxed">
                    {note.content.replace(/[#>*_`]/g, '') || 'Note sans contenu.'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Note Detail */}
          <div className="lg:col-span-7 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-7">
            {activeNote ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E2E6EB] dark:border-[#232B36]">
                  <div>
                    <p className="text-xs text-[#525C68] dark:text-[#8E9AA8] mb-1.5">
                      {NOTE_CATEGORY_LABELS[activeNote.category]}
                      {activeNote.scriptureRef && ` · ${activeNote.scriptureRef}`}
                      {` · ${formatRelativeDate(activeNote.updatedAt)}`}
                    </p>
                    <h2 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
                      {activeNote.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleEnrich(activeNote)}
                      disabled={enriching}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E3A5F] dark:text-[#9FC0EC] border border-[#C7D5E8] dark:border-[#2D3E54] hover:bg-[#1E3A5F]/5 dark:hover:bg-[#7DA3D6]/10 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                    >
                      {enriching ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {enriching ? 'Analyse...' : "Approfondir avec l'IA"}
                    </button>
                    <button
                      onClick={() => openEdit(activeNote)}
                      className="px-3 py-2 text-xs font-medium text-[#14171A] dark:text-[#E8EDF2] border border-[#E2E6EB] dark:border-[#232B36] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2430] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={async () => {
                        await onDeleteNote(activeNote.id);
                        setSelectedId(null);
                        onToast('Note supprimée.');
                      }}
                      className="inline-flex items-center justify-center w-8 h-8 text-[#525C68] hover:text-[#B42318] dark:hover:text-[#F97066] rounded-lg hover:bg-[#B42318]/5 transition-colors cursor-pointer"
                      aria-label="Supprimer cette note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <MarkdownRenderer content={activeNote.content} />

                <div className="mt-8 pt-5 border-t border-[#E2E6EB] dark:border-[#232B36] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#525C68] dark:text-[#8E9AA8]">
                  {activeNote.source && <span>Source : {activeNote.source}</span>}
                  {activeNote.sermonId && sermonMap.has(activeNote.sermonId) && (
                    <span>Sermon lié : {sermonMap.get(activeNote.sermonId)}</span>
                  )}
                  {activeNote.tags.length > 0 && <span>Mots-clés : {activeNote.tags.join(', ')}</span>}
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-sm text-[#525C68] dark:text-[#8E9AA8]">
                Sélectionnez une fiche à gauche pour lire son contenu complet ou l’approfondir avec
                l’assistant IA.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-xl bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E2E6EB] dark:border-[#232B36]">
              <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
                {editingNote ? 'Modifier la note' : 'Nouvelle note biblique'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#525C68] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Titre
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Le verbe grec menô dans Jean 15"
                  className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Référence biblique
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={scriptureRef}
                    onChange={(e) => setScriptureRef(e.target.value)}
                    placeholder="Ex. Jean 15.4-7"
                    className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Catégorie
                  </label>
                  <select
                    value={noteCategory}
                    onChange={(e) => setNoteCategory(e.target.value as NoteCategory)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  >
                    {(Object.keys(NOTE_CATEGORY_LABELS) as NoteCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {NOTE_CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Contenu
                </label>
                <textarea
                  rows={7}
                  maxLength={40000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Rédigez votre observation, citation ou analyse..."
                  className="w-full px-3 py-2 text-sm leading-relaxed bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Source ou auteur
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder="Ex. Augustin, Confessions"
                    className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Lier à un sermon
                  </label>
                  <select
                    value={sermonId}
                    onChange={(e) => setSermonId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  >
                    <option value="">Aucun sermon</option>
                    {sermons.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Mots-clés (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Grec, Grâce, Espérance"
                  className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E6EB] dark:border-[#232B36]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] rounded-lg cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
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
