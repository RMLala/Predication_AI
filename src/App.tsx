import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookOpen,
  LogOut,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { LandingPage } from './components/LandingPage';
import { SermonEditor } from './components/SermonEditor';
import { NotesLibrary } from './components/NotesLibrary';
import { SeriesView } from './components/SeriesView';
import { AiStudio } from './components/AiStudio';
import { PulpitMode } from './components/PulpitMode';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LicenseGate } from './components/LicenseGate';
import { LicenseAdminView } from './components/LicenseAdminView';
import {
  fetchUserLicense,
  formatLicenseDate,
  getRemainingDays,
  isAdminUser,
  isLicenseCurrentlyActive,
  redeemLicenseKey,
} from './lib/licensing';
import {
  KeyRound,
} from 'lucide-react';
import {
  auth,
  createNote,
  createSeries,
  createSermon,
  deleteNote,
  deleteSeries,
  deleteSermon,
  fetchOrCreateProfile,
  formatRelativeDate,
  loadNotes,
  loadSeries,
  loadSermons,
  seedSampleWorkspace,
  signInWithGoogle,
  signOutUser,
  updateNote,
  updateSeries,
  updateSermon,
  updateUserProfile,
} from './lib/firebase';
import { buildSampleWorkspace } from './lib/seedData';
import {
  LICENSE_PLAN_LABELS,
  SERMON_STATUS_LABELS,
  TRANSLATION_LABELS,
  type BibleTranslation,
  type BiblicalNote,
  type NoteCategory,
  type SeriesStatus,
  type Sermon,
  type SermonSeries,
  type SermonStatus,
  type UserLicense,
  type UserProfile,
  type ViewMode,
} from './types';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('chaire_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('chaire_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Auth & loading state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loadingData, setLoadingData] = useState(false);

  // Domain state backed by Firestore
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [license, setLicense] = useState<UserLicense | null>(null);
  const [licenseChecked, setLicenseChecked] = useState(false);
  const [series, setSeries] = useState<SermonSeries[]>([]);
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [notes, setNotes] = useState<BiblicalNote[]>([]);

  // Navigation & view state
  const [view, setView] = useState<ViewMode>('library');
  const [aiInitialMode, setAiInitialMode] = useState<'chat' | 'series' | 'group'>('chat');
  const [activeSermonId, setActiveSermonId] = useState<string | null>(null);
  const [pulpitSermon, setPulpitSermon] = useState<Sermon | null>(null);

  // Library filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<SermonStatus | 'all'>('all');
  const [seriesFilter, setSeriesFilter] = useState<string>('all');

  // Settings & toast
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [prefName, setPrefName] = useState('');
  const [prefChurch, setPrefChurch] = useState('');
  const [prefTranslation, setPrefTranslation] = useState<BibleTranslation>('LSG');
  const [prefDuration, setPrefDuration] = useState(30);
  const [upgradeKey, setUpgradeKey] = useState('');
  const [upgradeBusy, setUpgradeBusy] = useState(false);
  const [upgradeError, setUpgradeError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setLicense(null);
        setLicenseChecked(false);
        setSeries([]);
        setSermons([]);
        setNotes([]);
        return;
      }
      setLoadingData(true);
      try {
        const [prof, lic, serList, srmList, noteList] = await Promise.all([
          fetchOrCreateProfile(nextUser),
          fetchUserLicense(nextUser.uid),
          loadSeries(nextUser.uid),
          loadSermons(nextUser.uid),
          loadNotes(nextUser.uid),
        ]);
        setProfile(prof);
        setLicense(lic);
        setLicenseChecked(true);
        setSeries(serList);
        setSermons(srmList);
        setNotes(noteList);
      } finally {
        setLoadingData(false);
      }
    });
    return unsub;
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? "La connexion Google n'a pas abouti. Veuillez réessayer."
          : 'Erreur de connexion.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setView('library');
    setActiveSermonId(null);
  };

  const refreshAll = async (uid: string) => {
    const [serList, srmList, noteList] = await Promise.all([
      loadSeries(uid),
      loadSermons(uid),
      loadNotes(uid),
    ]);
    setSeries(serList);
    setSermons(srmList);
    setNotes(noteList);
  };

  const handleSeedExamples = async () => {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      await seedSampleWorkspace(user.uid, buildSampleWorkspace());
      await refreshAll(user.uid);
      showToast('Exemples de prédication chargés.');
    } finally {
      setSeeding(false);
    }
  };

  const handleNewSermon = async (
    title = 'Nouvelle prédication',
    scriptureRef = '',
    content = '',
  ) => {
    if (!user) return;
    const created = await createSermon(user.uid, {
      title,
      scriptureRef,
      content,
      estimatedMinutes: profile?.defaultDurationMin || 30,
      seriesId: seriesFilter !== 'all' ? seriesFilter : '',
    });
    setSermons((prev) => [created, ...prev]);
    setActiveSermonId(created.id);
    setView('editor');
  };

  const handleSaveSermon = async (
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
  ) => {
    if (!user) return;
    await updateSermon(user.uid, id, data);
    setSermons((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, ...data, updatedAt: new Date().toISOString() } : s,
      ),
    );
  };

  const handleDeleteSermon = async (id: string) => {
    if (!user) return;
    await deleteSermon(user.uid, id);
    setSermons((prev) => prev.filter((s) => s.id !== id));
    if (activeSermonId === id) setActiveSermonId(null);
  };

  const handleCreateNote = async (data: {
    title: string;
    scriptureRef: string;
    category: NoteCategory;
    content: string;
    source: string;
    sermonId: string;
    tags: string[];
  }) => {
    if (!user) return;
    const created = await createNote(user.uid, data);
    setNotes((prev) => [created, ...prev]);
  };

  const handleUpdateNote = async (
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
  ) => {
    if (!user) return;
    await updateNote(user.uid, id, data);
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, ...data, updatedAt: new Date().toISOString() } : n,
      ),
    );
  };

  const handleDeleteNote = async (id: string) => {
    if (!user) return;
    await deleteNote(user.uid, id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleCreateSeries = async (data: {
    title: string;
    description: string;
    scriptureScope: string;
    status: SeriesStatus;
  }) => {
    if (!user) return;
    const created = await createSeries(user.uid, data);
    setSeries((prev) => [created, ...prev]);
  };

  const handleUpdateSeries = async (
    id: string,
    data: {
      title: string;
      description: string;
      scriptureScope: string;
      status: SeriesStatus;
    },
  ) => {
    if (!user) return;
    await updateSeries(user.uid, id, data);
    setSeries((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, ...data, updatedAt: new Date().toISOString() } : s,
      ),
    );
  };

  const handleDeleteSeries = async (id: string) => {
    if (!user) return;
    await deleteSeries(user.uid, id);
    setSeries((prev) => prev.filter((s) => s.id !== id));
    if (seriesFilter === id) setSeriesFilter('all');
  };

  const openSettings = () => {
    setPrefName(profile?.displayName || user?.displayName || '');
    setPrefChurch(profile?.churchName || '');
    setPrefTranslation(profile?.preferredTranslation || 'LSG');
    setPrefDuration(profile?.defaultDurationMin || 30);
    setSettingsOpen(true);
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await updateUserProfile(user.uid, {
      displayName: prefName,
      churchName: prefChurch,
      preferredTranslation: prefTranslation,
      defaultDurationMin: prefDuration,
    });
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: prefName.trim() || 'Prédicateur',
            churchName: prefChurch.trim(),
            preferredTranslation: prefTranslation,
            defaultDurationMin: prefDuration,
          }
        : prev,
    );
    setSettingsOpen(false);
    showToast('Préférences enregistrées.');
  };

  const filteredSermons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sermons.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (seriesFilter !== 'all' && s.seriesId !== seriesFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.scriptureRef.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q)
      );
    });
  }, [sermons, search, statusFilter, seriesFilter]);

  const seriesMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of series) m.set(s.id, s.title);
    return m;
  }, [series]);

  const activeSermon = sermons.find((s) => s.id === activeSermonId) || null;
  const translation: BibleTranslation = profile?.preferredTranslation || 'LSG';
  const isAdmin = isAdminUser(user);
  const hasAccess = isAdmin || isLicenseCurrentlyActive(license);

  // Boot Gate
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-[#0D1117]">
        <p className="font-display text-xl text-[#525C68] dark:text-[#98A4B3]">Chaire</p>
      </div>
    );
  }

  // Signed-Out Editorial Landing
  if (!user) {
    return (
      <LandingPage
        onSignIn={handleSignIn}
        signingIn={signingIn}
        authError={authError}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
      />
    );
  }

  // License check loading gate
  if (!licenseChecked && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-[#0D1117]">
        <p className="font-display text-lg text-[#525C68] dark:text-[#98A4B3]">
          Vérification de votre licence...
        </p>
      </div>
    );
  }

  // License Paywall / Trial Activation Screen for unlicensed or expired accounts
  if (!hasAccess) {
    return (
      <LicenseGate
        uid={user.uid}
        userLabel={profile?.displayName || user.displayName || user.email || 'Prédicateur'}
        existingLicense={license}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        onSignOut={handleSignOut}
        onLicenseActivated={(lic) => {
          setLicense(lic);
          showToast(`Licence ${LICENSE_PLAN_LABELS[lic.plan]} activée.`);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0D1117] text-[#14171A] dark:text-[#E8EDF2]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-[#F8F9FA]/95 dark:bg-[#0D1117]/95 backdrop-blur-md border-b border-[#E2E6EB] dark:border-[#232B36]">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            onClick={() => setView('library')}
            className="font-display text-xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Chaire
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {[
              { id: 'library', label: 'Bibliothèque' },
              { id: 'notes', label: 'Notes' },
              { id: 'ai', label: 'Atelier IA' },
              { id: 'series', label: 'Séries' },
            ].map((item) => {
              const active = view === item.id || (item.id === 'library' && view === 'editor');
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'ai') setAiInitialMode('chat');
                    setView(item.id as ViewMode);
                  }}
                  className={`py-1 border-b-[1.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1E3A5F] text-[#14171A] dark:border-[#7DA3D6] dark:text-[#F0F4F8]'
                      : 'border-transparent text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            onClick={() => handleNewSermon()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] dark:hover:bg-[#93B4E0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nouveau sermon
          </button>
        </div>
      </header>

      {/* Mobile Compact Navigation Bar */}
      <div className="no-print md:hidden border-b border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'library', label: 'Bibliothèque' },
          { id: 'notes', label: 'Notes' },
          { id: 'ai', label: 'Atelier IA' },
          { id: 'series', label: 'Séries' },
        ].map((item) => {
          const active = view === item.id || (item.id === 'library' && view === 'editor');
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id as ViewMode)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#1E3A5F] text-white dark:bg-[#7DA3D6] dark:text-[#0D1117]'
                  : 'text-[#525C68] dark:text-[#98A4B3]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      {loadingData ? (
        <div className="max-w-[1280px] mx-auto px-6 py-16 space-y-4">
          <div className="h-9 w-64 bg-[#E6EAEE] dark:bg-[#1B222C] rounded-lg animate-pulse" />
          <div className="h-24 w-full bg-[#E6EAEE] dark:bg-[#1B222C] rounded-xl animate-pulse" />
          <div className="h-24 w-full bg-[#E6EAEE] dark:bg-[#1B222C] rounded-xl animate-pulse" />
        </div>
      ) : view === 'editor' && activeSermon ? (
        <SermonEditor
          sermon={activeSermon}
          series={series}
          notes={notes}
          translation={translation}
          onBack={() => setView('library')}
          onSave={handleSaveSermon}
          onDelete={handleDeleteSermon}
          onCreateNote={handleCreateNote}
          onEnterPulpit={(draft) => setPulpitSermon(draft)}
          onToast={showToast}
        />
      ) : view === 'notes' ? (
        <NotesLibrary
          notes={notes}
          sermons={sermons}
          translation={translation}
          onCreateNote={handleCreateNote}
          onUpdateNote={handleUpdateNote}
          onDeleteNote={handleDeleteNote}
          onToast={showToast}
        />
      ) : view === 'series' ? (
        <SeriesView
          series={series}
          sermons={sermons}
          onCreateSeries={handleCreateSeries}
          onUpdateSeries={handleUpdateSeries}
          onDeleteSeries={handleDeleteSeries}
          onFilterBySeries={(id) => {
            setSeriesFilter(id);
            setView('library');
          }}
          onOpenAiSeriesPlanner={() => {
            setAiInitialMode('series');
            setView('ai');
          }}
          onToast={showToast}
        />
      ) : view === 'licenses' && isAdmin ? (
        <LicenseAdminView adminUid={user.uid} onToast={showToast} />
      ) : view === 'ai' ? (
        <AiStudio
          key={aiInitialMode}
          initialMode={aiInitialMode}
          sermons={sermons}
          translation={translation}
          onCreateSermonFromAi={handleNewSermon}
          onSaveNoteFromAi={handleCreateNote}
          onToast={showToast}
        />
      ) : (
        <main className="max-w-[1280px] mx-auto px-6 py-8">
          {/* Library Heading & Utility Controls */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E6EB] dark:border-[#232B36]">
            <div>
              <h1 className="font-display text-3xl font-medium tracking-tight text-[#14171A] dark:text-[#F0F4F8]">
                Bibliothèque de prédications
              </h1>
              <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1 tabular-nums">
                {sermons.length} {sermons.length <= 1 ? 'sermon' : 'sermons'} · {notes.length}{' '}
                {notes.length <= 1 ? 'note' : 'notes'} · {series.length}{' '}
                {series.length <= 1 ? 'série' : 'séries'} · {translation}
                {license && !isAdmin
                  ? ` · ${LICENSE_PLAN_LABELS[license.plan]}${
                      license.plan !== 'lifetime'
                        ? ` (${getRemainingDays(license)} j restants)`
                        : ''
                    }`
                  : isAdmin
                    ? ' · Administrateur'
                    : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isAdmin && (
                <button
                  onClick={() => setView('licenses')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#C7D5E8] dark:border-[#2D3E54] bg-white dark:bg-[#141921] text-[#1E3A5F] dark:text-[#9FC0EC] hover:bg-[#F1F4F8] dark:hover:bg-[#1B2431] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Licences
                </button>
              )}
              <PWAInstallButton compact />
              <button
                onClick={() => setDarkMode((d) => !d)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] cursor-pointer"
                title={darkMode ? 'Mode clair' : 'Mode sombre'}
                aria-label="Changer de thème"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                onClick={openSettings}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] cursor-pointer"
                title="Préférences"
                aria-label="Préférences"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E6EB] dark:border-[#232B36] bg-white dark:bg-[#141921] text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Déconnexion
              </button>
            </div>
          </div>

          {/* Search & Segmented Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#EEF1F4] dark:bg-[#141921] rounded-lg overflow-x-auto max-w-full">
                {(
                  [
                    { id: 'all', label: 'Tous' },
                    { id: 'brouillon', label: 'Brouillons' },
                    { id: 'preparation', label: 'En préparation' },
                    { id: 'pret', label: 'Prêts' },
                    { id: 'preche', label: 'Prêchés' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === tab.id
                        ? 'bg-white dark:bg-[#1F2733] text-[#14171A] dark:text-[#F0F4F8] shadow-xs'
                        : 'text-[#525C68] dark:text-[#98A4B3] hover:text-[#14171A] dark:hover:text-[#F0F4F8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {series.length > 0 && (
                <select
                  value={seriesFilter}
                  onChange={(e) => setSeriesFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                >
                  <option value="all">Toutes les séries</option>
                  {series.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-[#717D8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un titre, passage..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg placeholder:text-[#86919E] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:focus:ring-[#7DA3D6]/30"
              />
            </div>
          </div>

          {/* Sermon Index */}
          {filteredSermons.length === 0 ? (
            <div className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-12 text-center">
              <BookOpen className="w-8 h-8 mx-auto text-[#717D8C] mb-3" />
              <h2 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#F0F4F8] mb-2">
                {sermons.length === 0
                  ? 'Votre atelier est prêt'
                  : 'Aucune prédication trouvée'}
              </h2>
              <p className="text-sm text-[#525C68] dark:text-[#98A4B3] max-w-md mx-auto mb-7 leading-relaxed">
                {sermons.length === 0
                  ? 'Rédigez votre première prédication ou chargez des exemples réalistes pour explorer immédiatement l’éditeur, les notes bibliques et l’assistant homilétique.'
                  : 'Modifiez vos filtres ou lancez une nouvelle recherche.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => handleNewSermon()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Rédiger un sermon
                </button>
                {sermons.length === 0 && (
                  <button
                    onClick={handleSeedExamples}
                    disabled={seeding}
                    className="px-5 py-2.5 text-sm font-medium text-[#14171A] dark:text-[#E8EDF2] border border-[#E2E6EB] dark:border-[#232B36] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2430] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                  >
                    {seeding ? 'Chargement...' : 'Charger des exemples'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl divide-y divide-[#E2E6EB] dark:divide-[#232B36] overflow-hidden">
              {filteredSermons.map((sermon) => {
                const words = sermon.content.trim()
                  ? sermon.content.trim().split(/\s+/).length
                  : 0;
                return (
                  <button
                    key={sermon.id}
                    onClick={() => {
                      setActiveSermonId(sermon.id);
                      setView('editor');
                    }}
                    className="w-full text-left px-6 py-5 hover:bg-[#F8FAFC] dark:hover:bg-[#19202B] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#525C68] dark:text-[#8E9AA8] mb-1.5">
                        <span>{SERMON_STATUS_LABELS[sermon.status]}</span>
                        {sermon.scriptureRef && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{sermon.scriptureRef}</span>
                          </>
                        )}
                        {sermon.seriesId && seriesMap.has(sermon.seriesId) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[200px]">
                              {seriesMap.get(sermon.seriesId)}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8] truncate">
                        {sermon.title}
                      </h2>
                      {sermon.summary && (
                        <p className="text-sm text-[#525C68] dark:text-[#98A4B3] mt-1 line-clamp-1">
                          {sermon.summary}
                        </p>
                      )}
                    </div>

                    <div className="flex sm:flex-col sm:items-end justify-between gap-1 text-xs text-[#525C68] dark:text-[#8E9AA8] tabular-nums shrink-0">
                      <span>
                        {sermon.scheduledDate || formatRelativeDate(sermon.updatedAt)}
                      </span>
                      <span>
                        {sermon.estimatedMinutes} min · {words} mots
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* Fullscreen Pulpit Presentation Mode */}
      {pulpitSermon && (
        <PulpitMode sermon={pulpitSermon} onClose={() => setPulpitSermon(null)} />
      )}

      {/* Preferences Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E2E6EB] dark:border-[#232B36]">
              <h2 className="font-display text-xl font-medium text-[#14171A] dark:text-[#F0F4F8]">
                Préférences de l'atelier
              </h2>
              <button
                onClick={() => setSettingsOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#525C68] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Nom affiché
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={prefName}
                  onChange={(e) => setPrefName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                  Église ou communauté (optionnel)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={prefChurch}
                  onChange={(e) => setPrefChurch(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Traduction par défaut
                  </label>
                  <select
                    value={prefTranslation}
                    onChange={(e) => setPrefTranslation(e.target.value as BibleTranslation)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                  >
                    {(Object.keys(TRANSLATION_LABELS) as BibleTranslation[]).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525C68] dark:text-[#98A4B3] mb-1.5">
                    Durée cible (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={prefDuration}
                    onChange={(e) => setPrefDuration(Number(e.target.value) || 30)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E6EB] dark:border-[#232B36]">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 text-sm text-[#525C68] dark:text-[#98A4B3] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>

            {/* License Status & Upgrade */}
            <div className="mt-6 pt-5 border-t border-[#E2E6EB] dark:border-[#232B36] space-y-3">
              <p className="text-xs font-medium text-[#525C68] dark:text-[#98A4B3]">
                Licence active :{' '}
                <span className="text-[#14171A] dark:text-[#F0F4F8]">
                  {isAdmin
                    ? 'Administrateur (illimité)'
                    : license
                      ? `${LICENSE_PLAN_LABELS[license.plan]} · ${formatLicenseDate(license.expiresAt)}`
                      : 'Aucune'}
                </span>
              </p>
              {!isAdmin && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={upgradeKey}
                      onChange={(e) => setUpgradeKey(e.target.value.toUpperCase())}
                      placeholder="Activer une nouvelle clé..."
                      className="flex-1 min-w-0 px-3 py-2 text-xs font-mono uppercase bg-[#F8F9FA] dark:bg-[#0D1117] border border-[#E2E6EB] dark:border-[#232B36] rounded-lg focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={upgradeBusy || !upgradeKey.trim()}
                      onClick={async () => {
                        setUpgradeError('');
                        setUpgradeBusy(true);
                        try {
                          const updated = await redeemLicenseKey(
                            user.uid,
                            profile?.displayName || user.displayName || 'Prédicateur',
                            upgradeKey,
                          );
                          setLicense(updated);
                          setUpgradeKey('');
                          showToast(`Formule mise à jour : ${LICENSE_PLAN_LABELS[updated.plan]}.`);
                        } catch (err) {
                          setUpgradeError(
                            err instanceof Error ? err.message : 'Clé invalide.',
                          );
                        } finally {
                          setUpgradeBusy(false);
                        }
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      {upgradeBusy ? '...' : 'Activer'}
                    </button>
                  </div>
                  {upgradeError && (
                    <p className="text-xs text-[#B42318] dark:text-[#F97066]">{upgradeError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 text-sm font-medium text-white bg-[#14171A] dark:bg-[#E8EDF2] dark:text-[#0D1117] rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
