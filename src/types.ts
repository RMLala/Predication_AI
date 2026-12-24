export type BibleTranslation = 'LSG' | 'S21' | 'BDS' | 'TOB' | 'NBS' | 'NEG';

export type SermonStatus = 'brouillon' | 'preparation' | 'pret' | 'preche';

export type SeriesStatus = 'en_cours' | 'planifiee' | 'terminee';

export type NoteCategory = 'exegese' | 'illustration' | 'citation' | 'reflexion' | 'theme';

export type ViewMode = 'library' | 'editor' | 'notes' | 'ai' | 'series' | 'licenses';

export type LicensePlan = 'trial_7d' | 'monthly' | 'annual' | 'lifetime';

export type PaidLicensePlan = 'monthly' | 'annual' | 'lifetime';

export type LicenseStatus = 'active' | 'revoked';

export type LicenseKeyStatus = 'available' | 'redeemed' | 'revoked';

export type AiToolType =
  | 'outline'
  | 'exegesis'
  | 'illustrations'
  | 'application'
  | 'refine'
  | 'enrich_note'
  | 'series_plan'
  | 'group_guide'
  | 'titles';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  churchName: string;
  preferredTranslation: BibleTranslation;
  defaultDurationMin: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserLicense {
  ownerId: string;
  plan: LicensePlan;
  status: LicenseStatus;
  keyUsed: string;
  holderLabel: string;
  startedAt?: unknown;
  expiresAt?: unknown | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LicenseKey {
  code: string;
  plan: PaidLicensePlan;
  status: LicenseKeyStatus;
  buyerLabel: string;
  redeemedBy: string;
  redeemedAt?: unknown | null;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SermonSeries {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  scriptureScope: string;
  status: SeriesStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Sermon {
  id: string;
  ownerId: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BiblicalNote {
  id: string;
  ownerId: string;
  title: string;
  scriptureRef: string;
  category: NoteCategory;
  content: string;
  source: string;
  sermonId: string;
  tags: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export const ADMIN_EMAIL = 'lalainaadclick@gmail.com';

export const LICENSE_PLAN_LABELS: Record<LicensePlan, string> = {
  trial_7d: 'Essai gratuit 7 jours',
  monthly: 'Mensuel',
  annual: 'Annuel',
  lifetime: 'À vie',
};

export const LICENSE_KEY_STATUS_LABELS: Record<LicenseKeyStatus, string> = {
  available: 'Disponible',
  redeemed: 'Utilisée',
  revoked: 'Révoquée',
};

export const SERMON_STATUS_LABELS: Record<SermonStatus, string> = {
  brouillon: 'Brouillon',
  preparation: 'En préparation',
  pret: 'Prêt',
  preche: 'Prêché',
};

export const SERIES_STATUS_LABELS: Record<SeriesStatus, string> = {
  en_cours: 'En cours',
  planifiee: 'Planifiée',
  terminee: 'Terminée',
};

export const NOTE_CATEGORY_LABELS: Record<NoteCategory, string> = {
  exegese: 'Exégèse',
  illustration: 'Illustration',
  citation: 'Citation',
  reflexion: 'Réflexion',
  theme: 'Thème',
};

export const TRANSLATION_LABELS: Record<BibleTranslation, string> = {
  LSG: 'Louis Segond (1910)',
  S21: 'Segond 21',
  BDS: 'Bible du Semeur',
  TOB: 'Traduction Œcuménique',
  NBS: 'Nouvelle Bible Segond',
  NEG: 'Nouvelle Édition de Genève',
};

export const EDITORIAL_IMAGES = {
  heroScripture: '/src/assets/images/hero_open_scripture_1797695160995.jpg',
  seriesChapel: '/src/assets/images/series_grace_light_1797695161716.jpg',
  studyDesk: '/src/assets/images/study_desk_notes_1797695160903.jpg',
} as const;
