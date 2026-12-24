import { useState } from 'react';
import {
  BookMarked,
  Check,
  Copy,
  FilePlus2,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { runAiTool, sendAiChat } from '../lib/ai';
import {
  TRANSLATION_LABELS,
  type AiChatMessage,
  type BibleTranslation,
  type NoteCategory,
  type Sermon,
} from '../types';

interface AiStudioProps {
  initialMode?: 'chat' | 'series' | 'group';
  sermons: Sermon[];
  translation: BibleTranslation;
  onCreateSermonFromAi: (title: string, scriptureRef: string, content: string) => Promise<void>;
  onSaveNoteFromAi: (data: {
    title: string;
    scriptureRef: string;
    category: NoteCategory;
    content: string;
    source: string;
    sermonId: string;
    tags: string[];
  }) => Promise<void>;
  onToast: (message: string) => void;
}

const STARTER_PROMPTS = [
  'Propose un plan expositif en 3 points pour Romains 8.28-39 (30 minutes).',
  'Explique le contraste entre la grâce et le mérite dans la parabole du fils prodigue (Luc 15).',
  'Comment travailler mes transitions pour qu’une prédication reste claire à l’oral ?',
  'Donne-moi 3 illustrations sobres sur le thème du pardon sans tomber dans le cliché.',
];

export function AiStudio({
  initialMode = 'chat',
  sermons,
  translation,
  onCreateSermonFromAi,
  onSaveNoteFromAi,
  onToast,
}: AiStudioProps) {
  const [mode, setMode] = useState<'chat' | 'series' | 'group'>(initialMode);

  // Conversational homiletic assistant
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [contextRef, setContextRef] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Series planner state
  const [seriesTitle, setSeriesTitle] = useState('');
  const [seriesScope, setSeriesScope] = useState('');
  const [seriesTheme, setSeriesTheme] = useState('');
  const [seriesWeeks, setSeriesWeeks] = useState(4);
  const [seriesResult, setSeriesResult] = useState('');
  const [seriesLoading, setSeriesLoading] = useState(false);

  // Group guide state
  const [selectedSermonId, setSelectedSermonId] = useState(sermons[0]?.id || '');
  const [groupRef, setGroupRef] = useState('');
  const [groupTheme, setGroupTheme] = useState('');
  const [groupResult, setGroupResult] = useState('');
  const [groupLoading, setGroupLoading] = useState(false);

  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    onToast('Copié dans le presse-papiers.');
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleChatSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || chatLoading) return;
    setError('');
    const next: AiChatMessage[] = [
      ...messages,
      {
        id: `u_${Date.now()}`,
        role: 'user',
        text,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      },
    ];
    setMessages(next);
    setInput('');
    setChatLoading(true);
    try {
      const reply = await sendAiChat(
        next.map((m) => ({ role: m.role, text: m.text })),
        { scriptureRef: contextRef.trim() || undefined, translation },
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: reply,
          timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de l'assistant homilétique.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleGenerateSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seriesScope.trim() && !seriesTheme.trim()) return;
    setError('');
    setSeriesLoading(true);
    try {
      const text = await runAiTool({
        tool: 'series_plan',
        title: seriesTitle.trim() || seriesTheme.trim(),
        scriptureRef: seriesScope.trim(),
        theme: seriesTheme.trim(),
        weeks: seriesWeeks,
        translation,
      });
      setSeriesResult(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération de la série.');
    } finally {
      setSeriesLoading(false);
    }
  };

  const handleGenerateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = sermons.find((s) => s.id === selectedSermonId);
    setError('');
    setGroupLoading(true);
    try {
      const text = await runAiTool({
        tool: 'group_guide',
        title: chosen?.title || groupTheme.trim() || 'Étude biblique',
        scriptureRef: chosen?.scriptureRef || groupRef.trim(),
        theme: groupTheme.trim(),
        content: chosen?.content || '',
        translation,
      });
      setGroupResult(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création du guide.');
    } finally {
      setGroupLoading(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E6EB] dark:border-[#232B36]">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8]">
            Assistant IA homilétique
          </h1>
          <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1">
            Traduction de référence : {TRANSLATION_LABELS[translation]} · Exégèse, plans et
            préparation pastorale
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EEF1F4] dark:bg-[#141921] rounded-lg w-fit">
          <button
            onClick={() => setMode('chat')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'chat'
                ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Dialogue
          </button>
          <button
            onClick={() => setMode('series')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'series'
                ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Plan de série
          </button>
          <button
            onClick={() => setMode('group')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'group'
                ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            Guide de groupe
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-5 p-4 rounded-xl bg-[#FEF3F2] dark:bg-[#2C1616] border border-[#FECDCA] dark:border-[#5C2626] text-sm text-[#B42318] dark:text-[#F97066]">
          {error}
        </div>
      )}

      {/* Mode 1: Conversational Homiletic Assistant */}
      {mode === 'chat' && (
        <div className="mt-6 grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl flex flex-col min-h-[560px] max-h-[72vh]">
            <div className="px-6 py-4 border-b border-[#E2E6EB] dark:border-[#232B36] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs text-[#525C68] dark:text-[#8E9AA8] whitespace-nowrap shrink-0">
                  Passage actif :
                </span>
                <input
                  type="text"
                  value={contextRef}
                  onChange={(e) => setContextRef(e.target.value)}
                  placeholder="Ex. Matthieu 5.1-12"
                  className="min-w-0 w-48 px-2.5 py-1 text-xs font-mono bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-md focus:outline-none"
                />
              </div>
              {messages.length > 0 && (
                <button
                  onClick={() => setMessages([])}
                  className="inline-flex items-center gap-1.5 text-xs text-[#525C68] hover:text-[#14171A] dark:hover:text-[#F0F4F8] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Nouveau dialogue
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {messages.length === 0 ? (
                <div className="max-w-xl py-8">
                  <h2 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-2">
                    Posez votre question homilétique
                  </h2>
                  <p className="text-sm text-[#525C68] dark:text-[#98A4B3] leading-relaxed mb-6">
                    Travaillez un texte biblique, comparez des structures de prédication, affinez
                    une explication théologique ou préparez un appel pastoral sobre et profond.
                  </p>
                  <div className="space-y-2">
                    {STARTER_PROMPTS.map((p) => (
                      <button
                        key={p}
                        onClick={() => handleChatSend(p)}
                        className="w-full text-left px-4 py-3 text-sm text-[#1E3A5F] dark:text-[#9FC0EC] bg-[#F4F7FA] dark:bg-[#19212D] hover:bg-[#EBF0F6] dark:hover:bg-[#202B3A] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg transition-colors cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-5 ${
                      msg.role === 'user'
                        ? 'bg-[#1E3A5F] text-white ml-auto max-w-[82%]'
                        : 'bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] mr-auto max-w-[95%]'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <>
                        <div className="text-[15px]">
                          <MarkdownRenderer content={msg.text} />
                        </div>
                        <div className="mt-4 pt-3 border-t border-[#E2E6EB] dark:border-[#232B36] flex flex-wrap items-center gap-3 text-xs text-[#525C68] dark:text-[#8E9AA8]">
                          <button
                            onClick={() => copyText(msg.text, msg.id)}
                            className="inline-flex items-center gap-1 hover:text-[#14171A] dark:hover:text-[#F0F4F8] cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3.5 h-3.5 text-[#15803D]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            Copier
                          </button>
                          <button
                            onClick={() =>
                              onCreateSermonFromAi(
                                contextRef ? `Prédication — ${contextRef}` : 'Nouvelle prédication',
                                contextRef,
                                msg.text,
                              )
                            }
                            className="inline-flex items-center gap-1 hover:text-[#1E3A5F] dark:hover:text-[#9FC0EC] cursor-pointer"
                          >
                            <FilePlus2 className="w-3.5 h-3.5" />
                            Créer un sermon
                          </button>
                          <button
                            onClick={async () => {
                              await onSaveNoteFromAi({
                                title: contextRef
                                  ? `Note homilétique — ${contextRef}`
                                  : 'Note de l’atelier IA',
                                scriptureRef: contextRef,
                                category: 'reflexion',
                                content: msg.text,
                                source: 'Assistant homilétique Chaire',
                                sermonId: '',
                                tags: ['Assistant IA'],
                              });
                              onToast('Note enregistrée dans votre bibliothèque.');
                            }}
                            className="inline-flex items-center gap-1 hover:text-[#1E3A5F] dark:hover:text-[#9FC0EC] cursor-pointer"
                          >
                            <BookMarked className="w-3.5 h-3.5" />
                            Enregistrer en note
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                ))
              )}
              {chatLoading && (
                <div className="flex items-center gap-2 text-sm text-[#525C68] dark:text-[#8E9AA8]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1E3A5F] dark:text-[#7DA3D6]" />
                  Rédaction en cours...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleChatSend();
              }}
              className="p-4 border-t border-[#E2E6EB] dark:border-[#232B36] flex items-center gap-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Écrivez votre demande (ex. Analyse le verset 4, propose un plan en 3 points...)"
                className="flex-1 min-w-0 px-4 py-2.5 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
              />
              <button
                type="submit"
                disabled={chatLoading || !input.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Envoyer
              </button>
            </form>
          </div>

          {/* Right Reference Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6">
              <h3 className="font-display text-lg font-medium text-[#14171A] dark:text-[#F0F4F8] mb-3">
                Usages recommandés
              </h3>
              <ul className="space-y-2.5 text-sm text-[#525C68] dark:text-[#98A4B3] leading-relaxed">
                <li>Précisez le passage biblique en haut pour ancrer chaque réponse dans le texte.</li>
                <li>Demandez des nuances grecques ou hébraïques avec leurs occurrences majeures.</li>
                <li>Convertissez instantanément toute réponse en sermon complet ou en note biblique.</li>
              </ul>
            </div>

            {sermons.length > 0 && (
              <div className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6">
                <h3 className="font-display text-lg font-medium text-[#14171A] dark:text-[#F0F4F8] mb-3">
                  Charger un passage récent
                </h3>
                <div className="space-y-2">
                  {sermons.slice(0, 4).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setContextRef(s.scriptureRef || s.title);
                        onToast(`Passage actif : ${s.scriptureRef || s.title}`);
                      }}
                      className="w-full text-left py-2 border-b last:border-0 border-[#E2E6EB] dark:border-[#232B36] hover:text-[#1E3A5F] dark:hover:text-[#9FC0EC] transition-colors cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#14171A] dark:text-[#F0F4F8] truncate">
                        {s.title}
                      </p>
                      <p className="text-xs font-mono text-[#525C68] dark:text-[#8E9AA8]">
                        {s.scriptureRef || 'Sans référence'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 2: Multi-week Series Planner */}
      {mode === 'series' && (
        <div className="mt-6 grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateSeries}
            className="lg:col-span-5 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
              Concevoir un plan de série
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                Titre envisagé
              </label>
              <input
                type="text"
                value={seriesTitle}
                onChange={(e) => setSeriesTitle(e.target.value)}
                placeholder="Ex. Vivre l’espérance au quotidien"
                className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                Livre ou étendue biblique
              </label>
              <input
                type="text"
                value={seriesScope}
                onChange={(e) => setSeriesScope(e.target.value)}
                placeholder="Ex. Épître aux Philippiens"
                className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                Orientation pastorale
              </label>
              <textarea
                rows={3}
                value={seriesTheme}
                onChange={(e) => setSeriesTheme(e.target.value)}
                placeholder="Thème central, saison liturgique, besoins de l’assemblée..."
                className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5 tabular-nums">
                Nombre de dimanches ({seriesWeeks})
              </label>
              <input
                type="range"
                min={2}
                max={12}
                value={seriesWeeks}
                onChange={(e) => setSeriesWeeks(Number(e.target.value))}
                className="w-full accent-[#1E3A5F] dark:accent-[#7DA3D6]"
              />
            </div>
            <button
              type="submit"
              disabled={seriesLoading || (!seriesScope.trim() && !seriesTheme.trim())}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {seriesLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {seriesLoading ? 'Élaboration en cours...' : 'Générer le plan de série'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-7 min-h-[380px]">
            {seriesResult ? (
              <>
                <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E2E6EB] dark:border-[#232B36]">
                  <h3 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
                    Proposition de parcours
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyText(seriesResult, 'series')}
                      className="px-3 py-1.5 text-xs font-medium border border-[#E2E6EB] dark:border-[#232B36] rounded-lg cursor-pointer"
                    >
                      {copiedId === 'series' ? 'Copié' : 'Copier'}
                    </button>
                    <button
                      onClick={async () => {
                        await onSaveNoteFromAi({
                          title: `Plan de série — ${seriesTitle || seriesScope}`,
                          scriptureRef: seriesScope,
                          category: 'theme',
                          content: seriesResult,
                          source: 'Assistant homilétique Chaire',
                          sermonId: '',
                          tags: ['Série'],
                        });
                        onToast('Plan enregistré dans vos notes.');
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg cursor-pointer"
                    >
                      Enregistrer en note
                    </button>
                  </div>
                </div>
                <MarkdownRenderer content={seriesResult} />
              </>
            ) : (
              <div className="h-full flex items-center justify-center py-20 text-center text-sm text-[#525C68] dark:text-[#8E9AA8] max-w-md mx-auto">
                Renseignez un livre biblique ou un thème pastoral à gauche pour obtenir une
                progression semaine par semaine.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 3: Small Group Study Guide */}
      {mode === 'group' && (
        <div className="mt-6 grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateGroup}
            className="lg:col-span-5 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
              Guide de groupe de maison
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                Partir d’une prédication existante
              </label>
              <select
                value={selectedSermonId}
                onChange={(e) => setSelectedSermonId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              >
                <option value="">Sujet libre</option>
                {sermons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            {!selectedSermonId && (
              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Passage biblique
                </label>
                <input
                  type="text"
                  value={groupRef}
                  onChange={(e) => setGroupRef(e.target.value)}
                  placeholder="Ex. Marc 4.35-41"
                  className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                Précisions pour le groupe (optionnel)
              </label>
              <textarea
                rows={3}
                value={groupTheme}
                onChange={(e) => setGroupTheme(e.target.value)}
                placeholder="Ex. Groupe intergénérationnel, accent sur l’accueil..."
                className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={groupLoading || (!selectedSermonId && !groupRef.trim() && !groupTheme.trim())}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {groupLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BookMarked className="w-4 h-4" />
              )}
              {groupLoading ? 'Préparation en cours...' : 'Créer la fiche de partage'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-7 min-h-[380px]">
            {groupResult ? (
              <>
                <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E2E6EB] dark:border-[#232B36]">
                  <h3 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
                    Guide prêt à partager
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyText(groupResult, 'group')}
                      className="px-3 py-1.5 text-xs font-medium border border-[#E2E6EB] dark:border-[#232B36] rounded-lg cursor-pointer"
                    >
                      {copiedId === 'group' ? 'Copié' : 'Copier'}
                    </button>
                    <button
                      onClick={async () => {
                        const chosen = sermons.find((s) => s.id === selectedSermonId);
                        await onSaveNoteFromAi({
                          title: `Guide de groupe — ${chosen?.title || groupRef}`,
                          scriptureRef: chosen?.scriptureRef || groupRef,
                          category: 'reflexion',
                          content: groupResult,
                          source: 'Assistant homilétique Chaire',
                          sermonId: chosen?.id || '',
                          tags: ['Groupe de maison'],
                        });
                        onToast('Guide enregistré dans vos notes.');
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg cursor-pointer"
                    >
                      Enregistrer en note
                    </button>
                  </div>
                </div>
                <MarkdownRenderer content={groupResult} />
              </>
            ) : (
              <div className="h-full flex items-center justify-center py-20 text-center text-sm text-[#525C68] dark:text-[#8E9AA8] max-w-md mx-auto">
                Sélectionnez un sermon ou un passage pour générer un questionnaire de discussion et
                des pistes de prière pour la semaine.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
