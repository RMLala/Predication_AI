import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bold,
  BookMarked,
  Check,
  Copy,
  Download,
  Eye,
  Heading2,
  Heading3,
  List,
  Loader2,
  MessageSquare,
  PenLine,
  Presentation,
  Printer,
  Quote,
  Save,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { runAiTool, sendAiChat } from '../lib/ai';
import {
  NOTE_CATEGORY_LABELS,
  SERMON_STATUS_LABELS,
  type AiChatMessage,
  type AiToolType,
  type BibleTranslation,
  type BiblicalNote,
  type NoteCategory,
  type Sermon,
  type SermonSeries,
  type SermonStatus,
} from '../types';

interface SermonEditorProps {
  sermon: Sermon;
  series: SermonSeries[];
  notes: BiblicalNote[];
  translation: BibleTranslation;
  onBack: () => void;
  onSave: (
    id: string,
    data: {
      title: string;
      scriptureRef: string;
      seriesId: string;
      status: SermonStatus;
      scheduledDate: string;
      estimatedMinutes: number;
      summary: string;
      content: string;
      pulpitNotes: string;
      tags: string[];
    },
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onCreateNote: (data: {
    title: string;
    scriptureRef: string;
    category: NoteCategory;
    content: string;
    source: string;
    sermonId: string;
    tags: string[];
  }) => Promise<void>;
  onEnterPulpit: (draft: Sermon) => void;
  onToast: (message: string) => void;
}

const HOMILETIC_TOOLS: Array<{
  id: AiToolType;
  label: string;
  desc: string;
  noteCategory: NoteCategory;
}> = [
  {
    id: 'outline',
    label: 'Plan structuré',
    desc: 'Idée maîtresse et 3 mouvements équilibrés',
    noteCategory: 'theme',
  },
  {
    id: 'exegesis',
    label: 'Exégèse & langues',
    desc: 'Contexte, mots grecs/hébreux et renvois',
    noteCategory: 'exegese',
  },
  {
    id: 'illustrations',
    label: 'Illustrations',
    desc: '3 récits sobres et liés au passage',
    noteCategory: 'illustration',
  },
  {
    id: 'application',
    label: 'Application',
    desc: 'Pistes concrètes pour le cœur et la semaine',
    noteCategory: 'reflexion',
  },
  {
    id: 'refine',
    label: 'Révision & clarté',
    desc: 'Rythme oral, transitions et accroche',
    noteCategory: 'reflexion',
  },
  {
    id: 'titles',
    label: 'Titres',
    desc: '6 propositions de titres sobres et justes',
    noteCategory: 'theme',
  },
];

export function SermonEditor({
  sermon,
  series,
  notes,
  translation,
  onBack,
  onSave,
  onDelete,
  onCreateNote,
  onEnterPulpit,
  onToast,
}: SermonEditorProps) {
  const [title, setTitle] = useState(sermon.title);
  const [scriptureRef, setScriptureRef] = useState(sermon.scriptureRef);
  const [seriesId, setSeriesId] = useState(sermon.seriesId);
  const [status, setStatus] = useState<SermonStatus>(sermon.status);
  const [scheduledDate, setScheduledDate] = useState(sermon.scheduledDate);
  const [estimatedMinutes, setEstimatedMinutes] = useState(sermon.estimatedMinutes);
  const [summary, setSummary] = useState(sermon.summary);
  const [content, setContent] = useState(sermon.content);
  const [pulpitNotes, setPulpitNotes] = useState(sermon.pulpitNotes);
  const [tags, setTags] = useState(sermon.tags);

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editorMode, setEditorMode] = useState<'write' | 'preview'>('write');
  const [sideTab, setSideTab] = useState<'ai' | 'chat' | 'notes'>('ai');

  // AI tool panel state
  const [aiTheme, setAiTheme] = useState('');
  const [runningTool, setRunningTool] = useState<AiToolType | null>(null);
  const [aiResult, setAiResult] = useState<{ tool: AiToolType; text: string } | null>(null);
  const [aiError, setAiError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Embedded multi-turn homiletic chat
  const [chatMessages, setChatMessages] = useState<AiChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Reset form when switching sermon
  useEffect(() => {
    setTitle(sermon.title);
    setScriptureRef(sermon.scriptureRef);
    setSeriesId(sermon.seriesId);
    setStatus(sermon.status);
    setScheduledDate(sermon.scheduledDate);
    setEstimatedMinutes(sermon.estimatedMinutes);
    setSummary(sermon.summary);
    setContent(sermon.content);
    setPulpitNotes(sermon.pulpitNotes);
    setTags(sermon.tags);
    setDirty(false);
  }, [sermon.id]);

  const wordCount = useMemo(() => {
    const cleaned = content.replace(/[#>*_`\-]/g, ' ').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).length;
  }, [content]);

  const spokenMinutes = Math.max(1, Math.round(wordCount / 130));

  const persist = async (showToast = true) => {
    setSaving(true);
    try {
      await onSave(sermon.id, {
        title: title.trim() || 'Prédication sans titre',
        scriptureRef: scriptureRef.trim(),
        seriesId,
        status,
        scheduledDate,
        estimatedMinutes: Math.max(5, Math.min(180, Number(estimatedMinutes) || 30)),
        summary: summary.trim(),
        content,
        pulpitNotes,
        tags,
      });
      setDirty(false);
      if (showToast) onToast('Prédication sauvegardée.');
    } finally {
      setSaving(false);
    }
  };

  // Gentle debounced autosave (every 2.5s after user stops editing)
  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      void persist(false);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [dirty, title, scriptureRef, seriesId, status, scheduledDate, estimatedMinutes, summary, content, pulpitNotes]);

  const mark = <T,>(setter: (v: T) => void) => (val: T) => {
    setter(val);
    setDirty(true);
  };

  const insertSnippet = (snippet: string) => {
    const ta = textareaRef.current;
    if (!ta || editorMode !== 'write') {
      setContent((prev) => `${prev.trimEnd()}\n\n${snippet}`);
      setDirty(true);
      onToast('Extrait ajouté au manuscrit.');
      return;
    }
    const start = ta.selectionStart ?? content.length;
    const end = ta.selectionEnd ?? content.length;
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`;
    setContent(next);
    setDirty(true);
    onToast('Extrait inséré.');
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + snippet.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  const wrapSelection = (before: string, after = '') => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = content.slice(start, end) || 'texte';
    const next = `${content.slice(0, start)}${before}${selected}${after}${content.slice(end)}`;
    setContent(next);
    setDirty(true);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleRunTool = async (tool: AiToolType) => {
    setRunningTool(tool);
    setAiError('');
    try {
      const text = await runAiTool({
        tool,
        title,
        scriptureRef,
        theme: aiTheme.trim() || summary.trim(),
        content,
        durationMinutes: estimatedMinutes,
        translation,
      });
      setAiResult({ tool, text });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Erreur de l'assistant IA.");
    } finally {
      setRunningTool(null);
    }
  };

  const handleSendChat = async (customText?: string) => {
    const prompt = (customText ?? chatInput).trim();
    if (!prompt || chatLoading) return;

    const userMsg: AiChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: prompt,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };
    const nextMessages = [...chatMessages, userMsg];
    setChatMessages(nextMessages);
    setChatInput('');
    setChatLoading(true);
    setAiError('');

    try {
      const reply = await sendAiChat(
        nextMessages.map((m) => ({ role: m.role, text: m.text })),
        { title, scriptureRef, translation },
      );
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: reply,
          timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Impossible de joindre l'assistant.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    onToast('Copié dans le presse-papiers.');
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDownloadMd = () => {
    const md = `# ${title}\n\n**Passage :** ${scriptureRef || '—'}\n**Durée prévue :** ${estimatedMinutes} min\n\n${content}\n${pulpitNotes.trim() ? `\n---\n\n## Repères de chaire\n\n${pulpitNotes}` : ''}`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'predication').toLowerCase().replace(/[^a-z0-9àâéèêëîïôùûüç]+/gi, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Manuscrit exporté en Markdown.');
  };

  const linkedNotes = useMemo(() => {
    const direct = notes.filter((n) => n.sermonId === sermon.id);
    const others = notes.filter((n) => n.sermonId !== sermon.id);
    return { direct, others };
  }, [notes, sermon.id]);

  const draftSnapshot: Sermon = {
    ...sermon,
    title,
    scriptureRef,
    seriesId,
    status,
    scheduledDate,
    estimatedMinutes,
    summary,
    content,
    pulpitNotes,
    tags,
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Editor Secondary Action Bar */}
      <div className="no-print sticky top-16 z-20 bg-[#F8F9FA]/95 dark:bg-[#0D1117]/95 backdrop-blur-md border-b border-[#E2E6EB] dark:border-[#232B36]">
        <div className="max-w-[1440px] mx-auto px-5 h-14 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={async () => {
                if (dirty) await persist(false);
                onBack();
              }}
              className="inline-flex items-center gap-1.5 text-sm text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Bibliothèque
            </button>
            <span className="text-[#CBD2D9] dark:text-[#2F3946]" aria-hidden="true">
              /
            </span>
            <span className="text-xs text-[#525C68] dark:text-[#8E9AA8] tabular-nums whitespace-nowrap shrink-0">
              {wordCount} mots · ~{spokenMinutes} min
              {saving ? ' · Sauvegarde...' : dirty ? ' · Non enregistré' : ' · Sauvegardé'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setEditorMode(editorMode === 'write' ? 'preview' : 'write')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#14171A] dark:text-[#E8EDF2] border border-[#E2E6EB] dark:border-[#232B36] hover:bg-white dark:hover:bg-[#19202B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {editorMode === 'write' ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Aperçu
                </>
              ) : (
                <>
                  <PenLine className="w-3.5 h-3.5" />
                  Éditer
                </>
              )}
            </button>
            <button
              onClick={() => persist(true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#14171A] dark:text-[#E8EDF2] border border-[#E2E6EB] dark:border-[#232B36] hover:bg-white dark:hover:bg-[#19202B] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Sauvegarder
            </button>
            <button
              onClick={handleDownloadMd}
              className="inline-flex items-center justify-center w-8 h-8 text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg cursor-pointer"
              title="Exporter en Markdown"
              aria-label="Exporter en Markdown"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center justify-center w-8 h-8 text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg cursor-pointer"
              title="Imprimer le manuscrit"
              aria-label="Imprimer"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onEnterPulpit(draftSnapshot)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] dark:hover:bg-[#93B4E0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              Mode Chaire
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="max-w-[1440px] w-full mx-auto px-5 py-6 grid lg:grid-cols-12 gap-6 flex-1 items-start">
        {/* Manuscript Editor Column */}
        <section className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 lg:p-9">
          {/* Sermon Header Metadata */}
          <div className="space-y-4 pb-6 mb-6 border-b border-[#E2E6EB] dark:border-[#232B36]">
            <input
              type="text"
              value={title}
              maxLength={180}
              onChange={(e) => mark(setTitle)(e.target.value)}
              placeholder="Titre de la prédication"
              className="w-full font-display text-3xl lg:text-4xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8] bg-transparent focus:outline-none placeholder:text-[#98A4B3]"
            />

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
              <input
                type="text"
                value={scriptureRef}
                maxLength={160}
                onChange={(e) => mark(setScriptureRef)(e.target.value)}
                placeholder="Passage (ex. Jean 15.1-8)"
                className="px-3 py-2 text-xs font-mono bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
              />
              <select
                value={status}
                onChange={(e) => mark(setStatus)(e.target.value as SermonStatus)}
                className="px-3 py-2 text-xs bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              >
                {(Object.keys(SERMON_STATUS_LABELS) as SermonStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {SERMON_STATUS_LABELS[k]}
                  </option>
                ))}
              </select>
              <select
                value={seriesId}
                onChange={(e) => mark(setSeriesId)(e.target.value)}
                className="px-3 py-2 text-xs bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              >
                <option value="">Hors série</option>
                {series.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => mark(setScheduledDate)(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-2 text-xs bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none tabular-nums"
                />
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={estimatedMinutes}
                  onChange={(e) => mark(setEstimatedMinutes)(Number(e.target.value) || 30)}
                  title="Durée cible (minutes)"
                  className="w-16 px-2 py-2 text-xs font-mono text-center bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <input
              type="text"
              value={summary}
              maxLength={500}
              onChange={(e) => mark(setSummary)(e.target.value)}
              placeholder="Idée maîtresse en une phrase..."
              className="w-full text-sm italic text-[#525C68] dark:text-[#98A4B3] bg-transparent focus:outline-none placeholder:text-[#98A4B3]"
            />
          </div>

          {/* Formatting Toolbar */}
          {editorMode === 'write' && (
            <div className="no-print flex items-center gap-1 pb-4 mb-4 border-b border-[#E2E6EB] dark:border-[#232B36] overflow-x-auto">
              <button
                type="button"
                onClick={() => wrapSelection('\n## ', '\n')}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#525C68] dark:text-[#98A4B3] hover:bg-[#F1F3F5] dark:hover:bg-[#1E2632] cursor-pointer"
                title="Grand titre (##)"
              >
                <Heading2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('\n### ', '\n')}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#525C68] dark:text-[#98A4B3] hover:bg-[#F1F3F5] dark:hover:bg-[#1E2632] cursor-pointer"
                title="Sous-titre (###)"
              >
                <Heading3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('**', '**')}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#525C68] dark:text-[#98A4B3] hover:bg-[#F1F3F5] dark:hover:bg-[#1E2632] cursor-pointer"
                title="Gras"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('\n> « ', ' » — \n')}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#525C68] dark:text-[#98A4B3] hover:bg-[#F1F3F5] dark:hover:bg-[#1E2632] cursor-pointer"
                title="Citation biblique"
              >
                <Quote className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('\n- ', '\n')}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#525C68] dark:text-[#98A4B3] hover:bg-[#F1F3F5] dark:hover:bg-[#1E2632] cursor-pointer"
                title="Liste"
              >
                <List className="w-4 h-4" />
              </button>
              <div className="flex-1" />
              <button
                type="button"
                onClick={async () => {
                  await onDelete(sermon.id);
                  onToast('Prédication supprimée.');
                  onBack();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#717D8C] hover:text-[#B42318] dark:hover:text-[#F97066] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Supprimer
              </button>
            </div>
          )}

          {/* Manuscript Area */}
          {editorMode === 'write' ? (
            <textarea
              ref={textareaRef}
              value={content}
              maxLength={120000}
              onChange={(e) => mark(setContent)(e.target.value)}
              placeholder="Commencez votre manuscrit ici, ou utilisez l'assistant homilétique à droite pour structurer un plan, explorer l'exégèse ou insérer une note..."
              className="w-full min-h-[480px] bg-transparent text-[16px] leading-[1.75] text-[#1D232A] dark:text-[#E1E7EE] placeholder:text-[#98A4B3] focus:outline-none resize-y"
            />
          ) : (
            <div className="min-h-[480px] max-w-[68ch]">
              <MarkdownRenderer content={content || '_Aucun texte rédigé pour l’instant._'} />
            </div>
          )}

          {/* Pulpit Notes */}
          <div className="mt-8 pt-6 border-t border-[#E2E6EB] dark:border-[#232B36]">
            <label className="block text-xs font-medium text-[#525C68] dark:text-[#8E9AA8] mb-2">
              Repères de chaire (affichés en mode pupitre uniquement)
            </label>
            <textarea
              rows={3}
              maxLength={8000}
              value={pulpitNotes}
              onChange={(e) => mark(setPulpitNotes)(e.target.value)}
              placeholder="Pauses, versets à lire lentement, ton souhaité, transitions..."
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
            />
          </div>
        </section>

        {/* Right Companion Panel: AI Tools + Dialogue + Biblical Notes */}
        <aside className="no-print lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[8.5rem] bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl flex flex-col max-h-[calc(100vh-10rem)]">
          {/* Segmented Tabs */}
          <div className="p-2.5 border-b border-[#E2E6EB] dark:border-[#232B36]">
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F1F3F5] dark:bg-[#0D1117] rounded-lg">
              <button
                onClick={() => setSideTab('ai')}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sideTab === 'ai'
                    ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                    : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Outils IA
              </button>
              <button
                onClick={() => setSideTab('chat')}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sideTab === 'chat'
                    ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                    : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Dialogue
              </button>
              <button
                onClick={() => setSideTab('notes')}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sideTab === 'notes'
                    ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                    : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5" />
                Notes
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-4 overflow-y-auto flex-1">
            {aiError && (
              <div className="mb-4 p-3 rounded-lg bg-[#FEF3F2] dark:bg-[#2C1616] border border-[#FECDCA] dark:border-[#5C2626] text-xs text-[#B42318] dark:text-[#F97066]">
                {aiError}
              </div>
            )}

            {sideTab === 'ai' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Angle pastoral ou précision (optionnel)
                  </label>
                  <input
                    type="text"
                    value={aiTheme}
                    onChange={(e) => setAiTheme(e.target.value)}
                    placeholder="Ex. Insister sur l'espérance face au deuil..."
                    className="w-full px-3 py-2 text-xs bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {HOMILETIC_TOOLS.map((tool) => {
                    const busy = runningTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        disabled={runningTool !== null}
                        onClick={() => handleRunTool(tool.id)}
                        className="text-left p-3 rounded-lg border border-[#E2E6EB] dark:border-[#232B36] hover:border-[#1E3A5F]/40 dark:hover:border-[#7DA3D6]/50 hover:bg-[#F8FAFC] dark:hover:bg-[#19212C] transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#14171A] dark:text-[#F0F4F8]">
                            {tool.label}
                          </span>
                          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1E3A5F] dark:text-[#7DA3D6]" />}
                        </div>
                        <p className="text-[11px] text-[#525C68] dark:text-[#8E9AA8] mt-1 leading-snug">
                          {tool.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {runningTool && (
                  <div className="py-8 flex flex-col items-center justify-center text-xs text-[#525C68] dark:text-[#98A4B3] gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#1E3A5F] dark:text-[#7DA3D6]" />
                    Préparation en cours...
                  </div>
                )}

                {aiResult && !runningTool && (
                  <div className="pt-4 border-t border-[#E2E6EB] dark:border-[#232B36]">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-semibold text-[#1E3A5F] dark:text-[#9FC0EC]">
                        {HOMILETIC_TOOLS.find((t) => t.id === aiResult.tool)?.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleCopy(aiResult.text, 'tool')}
                          className="p-1.5 rounded-md text-[#525C68] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                          title="Copier"
                        >
                          {copiedKey === 'tool' ? (
                            <Check className="w-3.5 h-3.5 text-[#15803D]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => insertSnippet(`\n\n${aiResult.text}\n`)}
                          className="px-2.5 py-1 text-[11px] font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Insérer
                        </button>
                        <button
                          onClick={async () => {
                            const meta = HOMILETIC_TOOLS.find((t) => t.id === aiResult.tool);
                            await onCreateNote({
                              title: `${meta?.label || 'Note IA'} — ${scriptureRef || title}`,
                              scriptureRef,
                              category: meta?.noteCategory || 'reflexion',
                              content: aiResult.text,
                              source: 'Assistant homilétique Chaire',
                              sermonId: sermon.id,
                              tags: ['Assistant IA'],
                            });
                            onToast('Enregistré dans vos notes bibliques.');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium border border-[#E2E6EB] dark:border-[#232B36] hover:bg-[#F8F9FA] dark:hover:bg-[#1C2430] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Noter
                        </button>
                      </div>
                    </div>

                    <div className="text-sm max-h-[380px] overflow-y-auto pr-1">
                      <MarkdownRenderer content={aiResult.text} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {sideTab === 'chat' && (
              <div className="flex flex-col h-[500px]">
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {chatMessages.length === 0 ? (
                    <div className="space-y-2.5 py-2">
                      <p className="text-xs text-[#525C68] dark:text-[#98A4B3] leading-relaxed">
                        Dialoguez avec votre assistant homilétique au sujet de{' '}
                        <strong className="font-medium text-[#14171A] dark:text-[#F0F4F8]">
                          {scriptureRef || title}
                        </strong>
                        .
                      </p>
                      {[
                        'Comment rendre mon introduction plus vivante ?',
                        'Quels sont les liens avec l’Ancien Testament ?',
                        'Aide-moi à résumer ce message en une phrase mémorable.',
                      ].map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => handleSendChat(suggestion)}
                          className="w-full text-left px-3 py-2 text-xs text-[#1E3A5F] dark:text-[#9FC0EC] bg-[#F1F5F9] dark:bg-[#19212D] hover:bg-[#E7EEF6] dark:hover:bg-[#202B3A] rounded-lg transition-colors cursor-pointer"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  ) : (
                    chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-lg p-3 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#1E3A5F] text-white ml-6'
                            : 'bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] mr-2'
                        }`}
                      >
                        {msg.role === 'assistant' ? (
                          <>
                            <MarkdownRenderer content={msg.text} />
                            <div className="mt-2 pt-2 border-t border-[#E2E6EB] dark:border-[#232B36] flex items-center gap-3 text-[11px] text-[#525C68] dark:text-[#8E9AA8]">
                              <button
                                onClick={() => insertSnippet(`\n\n${msg.text}\n`)}
                                className="hover:text-[#1E3A5F] dark:hover:text-[#9FC0EC] cursor-pointer"
                              >
                                Insérer
                              </button>
                              <button
                                onClick={async () => {
                                  await onCreateNote({
                                    title: `Échange IA — ${scriptureRef || title}`,
                                    scriptureRef,
                                    category: 'reflexion',
                                    content: msg.text,
                                    source: 'Assistant homilétique Chaire',
                                    sermonId: sermon.id,
                                    tags: ['Homilétique'],
                                  });
                                  onToast('Réponse ajoutée aux notes.');
                                }}
                                className="hover:text-[#1E3A5F] dark:hover:text-[#9FC0EC] cursor-pointer"
                              >
                                Enregistrer en note
                              </button>
                            </div>
                          </>
                        ) : (
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        )}
                      </div>
                    ))
                  )}
                  {chatLoading && (
                    <div className="flex items-center gap-2 text-xs text-[#525C68] dark:text-[#8E9AA8] py-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Réflexion en cours...
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendChat();
                  }}
                  className="pt-3 mt-2 border-t border-[#E2E6EB] dark:border-[#232B36] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Posez une question homilétique..."
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] text-white disabled:opacity-50 cursor-pointer shrink-0"
                    aria-label="Envoyer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {sideTab === 'notes' && (
              <div className="space-y-4">
                {linkedNotes.direct.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-[#525C68] dark:text-[#8E9AA8] mb-2">
                      Liées à ce sermon ({linkedNotes.direct.length})
                    </p>
                    <div className="space-y-2">
                      {linkedNotes.direct.map((n) => (
                        <div
                          key={n.id}
                          className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36]"
                        >
                          <p className="text-[11px] text-[#525C68] dark:text-[#8E9AA8]">
                            {NOTE_CATEGORY_LABELS[n.category]}
                            {n.scriptureRef && ` · ${n.scriptureRef}`}
                          </p>
                          <p className="text-xs font-medium text-[#14171A] dark:text-[#F0F4F8] mt-0.5">
                            {n.title}
                          </p>
                          <p className="text-xs text-[#525C68] dark:text-[#98A4B3] mt-1 line-clamp-2">
                            {n.content.replace(/[#>*_`]/g, '')}
                          </p>
                          <button
                            onClick={() =>
                              insertSnippet(
                                `\n\n> **${n.title}**${n.scriptureRef ? ` (${n.scriptureRef})` : ''}\n> ${n.content.replace(/\n+/g, '\n> ')}\n`,
                              )
                            }
                            className="mt-2 text-[11px] font-medium text-[#1E3A5F] dark:text-[#9FC0EC] hover:underline cursor-pointer"
                          >
                            Insérer dans le sermon
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-xs font-medium text-[#525C68] dark:text-[#8E9AA8] mb-2">
                    Autres notes de votre bibliothèque ({linkedNotes.others.length})
                  </p>
                  {linkedNotes.others.length === 0 ? (
                    <p className="text-xs text-[#717D8C]">Aucune autre note enregistrée.</p>
                  ) : (
                    <div className="space-y-2">
                      {linkedNotes.others.slice(0, 12).map((n) => (
                        <div
                          key={n.id}
                          className="p-3 rounded-lg border border-[#E2E6EB] dark:border-[#232B36]"
                        >
                          <p className="text-[11px] text-[#525C68] dark:text-[#8E9AA8]">
                            {NOTE_CATEGORY_LABELS[n.category]}
                            {n.scriptureRef && ` · ${n.scriptureRef}`}
                          </p>
                          <p className="text-xs font-medium text-[#14171A] dark:text-[#F0F4F8] mt-0.5">
                            {n.title}
                          </p>
                          <button
                            onClick={() =>
                              insertSnippet(
                                `\n\n**${n.title}**${n.scriptureRef ? ` (${n.scriptureRef})` : ''}\n${n.content}\n`,
                              )
                            }
                            className="mt-1.5 text-[11px] font-medium text-[#1E3A5F] dark:text-[#9FC0EC] hover:underline cursor-pointer"
                          >
                            Insérer
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
