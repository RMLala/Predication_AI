import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  BibleTranslation,
  BiblicalNote,
  NoteCategory,
  SeriesStatus,
  Sermon,
  SermonSeries,
  SermonStatus,
  UserProfile,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Veuillez vérifier votre configuration Firebase.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

// Payload sanitizers strictly synchronized with firebase-blueprint.json limits
function clampText(val: string, maxLen: number): string {
  return (val || '').slice(0, maxLen);
}

function cleanTags(tags: string[] | undefined): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 8);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function timestampToMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export function formatRelativeDate(val: unknown): string {
  const ms = timestampToMs(val);
  if (!ms) return "À l'instant";
  const date = new Date(ms);
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// User Profile
export async function fetchOrCreateProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile: UserProfile = {
      ownerId: user.uid,
      displayName: clampText(user.displayName?.trim() || 'Prédicateur', 120),
      churchName: '',
      preferredTranslation: 'LSG',
      defaultDurationMin: 30,
    };
    await setDoc(ref, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    displayName: string;
    churchName: string;
    preferredTranslation: BibleTranslation;
    defaultDurationMin: number;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampText(updates.displayName.trim() || 'Prédicateur', 120),
      churchName: clampText(updates.churchName.trim(), 140),
      preferredTranslation: updates.preferredTranslation,
      defaultDurationMin: Math.min(120, Math.max(5, Math.round(updates.defaultDurationMin))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Series CRUD
export async function loadSeries(uid: string): Promise<SermonSeries[]> {
  const path = `users/${uid}/series`;
  try {
    const q = query(
      collection(db, 'users', uid, 'series'),
      where('ownerId', '==', uid),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<SermonSeries, 'id'>), id: d.id }))
      .sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSeries(
  uid: string,
  data: {
    title: string;
    description: string;
    scriptureScope: string;
    status: SeriesStatus;
  },
): Promise<SermonSeries> {
  const id = makeDocId('ser');
  const path = `users/${uid}/series/${id}`;
  const payload = {
    ownerId: uid,
    title: clampText(data.title.trim() || 'Nouvelle série', 140),
    description: clampText(data.description.trim(), 600),
    scriptureScope: clampText(data.scriptureScope.trim(), 120),
    status: data.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'series', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSeries(
  uid: string,
  id: string,
  data: {
    title: string;
    description: string;
    scriptureScope: string;
    status: SeriesStatus;
  },
): Promise<void> {
  const path = `users/${uid}/series/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'series', id), {
      title: clampText(data.title.trim() || 'Série sans titre', 140),
      description: clampText(data.description.trim(), 600),
      scriptureScope: clampText(data.scriptureScope.trim(), 120),
      status: data.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSeries(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/series/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'series', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Sermons CRUD
export async function loadSermons(uid: string): Promise<Sermon[]> {
  const path = `users/${uid}/sermons`;
  try {
    const q = query(
      collection(db, 'users', uid, 'sermons'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Sermon, 'id'>), id: d.id }))
      .sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSermon(
  uid: string,
  data: {
    title: string;
    scriptureRef?: string;
    seriesId?: string;
    status?: SermonStatus;
    scheduledDate?: string;
    estimatedMinutes?: number;
    summary?: string;
    content?: string;
    pulpitNotes?: string;
    tags?: string[];
  },
): Promise<Sermon> {
  const id = makeDocId('srm');
  const path = `users/${uid}/sermons/${id}`;
  const payload = {
    ownerId: uid,
    title: clampText((data.title || '').trim() || 'Nouvelle prédication', 180),
    scriptureRef: clampText((data.scriptureRef || '').trim(), 160),
    seriesId: clampText((data.seriesId || '').trim(), 128),
    status: data.status || 'brouillon',
    scheduledDate: clampText((data.scheduledDate || '').trim(), 32),
    estimatedMinutes: Math.min(180, Math.max(5, Math.round(data.estimatedMinutes || 30))),
    summary: clampText((data.summary || '').trim(), 500),
    content: clampText(data.content || '', 120000),
    pulpitNotes: clampText(data.pulpitNotes || '', 8000),
    tags: cleanTags(data.tags),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'sermons', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSermon(
  uid: string,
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
): Promise<void> {
  const path = `users/${uid}/sermons/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'sermons', id), {
      title: clampText(data.title.trim() || 'Prédication sans titre', 180),
      scriptureRef: clampText(data.scriptureRef.trim(), 160),
      seriesId: clampText(data.seriesId.trim(), 128),
      status: data.status,
      scheduledDate: clampText(data.scheduledDate.trim(), 32),
      estimatedMinutes: Math.min(180, Math.max(5, Math.round(data.estimatedMinutes || 30))),
      summary: clampText(data.summary.trim(), 500),
      content: clampText(data.content, 120000),
      pulpitNotes: clampText(data.pulpitNotes, 8000),
      tags: cleanTags(data.tags),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSermon(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/sermons/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sermons', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Notes CRUD
export async function loadNotes(uid: string): Promise<BiblicalNote[]> {
  const path = `users/${uid}/notes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'notes'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<BiblicalNote, 'id'>), id: d.id }))
      .sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNote(
  uid: string,
  data: {
    title: string;
    scriptureRef?: string;
    category: NoteCategory;
    content: string;
    source?: string;
    sermonId?: string;
    tags?: string[];
  },
): Promise<BiblicalNote> {
  const id = makeDocId('not');
  const path = `users/${uid}/notes/${id}`;
  const payload = {
    ownerId: uid,
    title: clampText((data.title || '').trim() || 'Note biblique', 160),
    scriptureRef: clampText((data.scriptureRef || '').trim(), 160),
    category: data.category,
    content: clampText(data.content || '', 40000),
    source: clampText((data.source || '').trim(), 200),
    sermonId: clampText((data.sermonId || '').trim(), 128),
    tags: cleanTags(data.tags),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'notes', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNote(
  uid: string,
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
): Promise<void> {
  const path = `users/${uid}/notes/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', id), {
      title: clampText(data.title.trim() || 'Note biblique', 160),
      scriptureRef: clampText(data.scriptureRef.trim(), 160),
      category: data.category,
      content: clampText(data.content, 40000),
      source: clampText(data.source.trim(), 200),
      sermonId: clampText(data.sermonId.trim(), 128),
      tags: cleanTags(data.tags),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNote(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/notes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Atomic explicit batch seed (only invoked by user action on empty library)
export async function seedSampleWorkspace(
  uid: string,
  samples: {
    series: Array<{
      id: string;
      title: string;
      description: string;
      scriptureScope: string;
      status: SeriesStatus;
    }>;
    sermons: Array<{
      id: string;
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
    }>;
    notes: Array<{
      id: string;
      title: string;
      scriptureRef: string;
      category: NoteCategory;
      content: string;
      source: string;
      sermonId: string;
      tags: string[];
    }>;
  },
): Promise<void> {
  try {
    // Batch 1: series must exist first so security rules' exists() check on sermons passes cleanly
    const seriesBatch = writeBatch(db);
    for (const s of samples.series) {
      seriesBatch.set(doc(db, 'users', uid, 'series', s.id), {
        ownerId: uid,
        title: clampText(s.title, 140),
        description: clampText(s.description, 600),
        scriptureScope: clampText(s.scriptureScope, 120),
        status: s.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await seriesBatch.commit();

    // Batch 2: sermons referencing created series
    const sermonBatch = writeBatch(db);
    for (const s of samples.sermons) {
      sermonBatch.set(doc(db, 'users', uid, 'sermons', s.id), {
        ownerId: uid,
        title: clampText(s.title, 180),
        scriptureRef: clampText(s.scriptureRef, 160),
        seriesId: clampText(s.seriesId, 128),
        status: s.status,
        scheduledDate: clampText(s.scheduledDate, 32),
        estimatedMinutes: s.estimatedMinutes,
        summary: clampText(s.summary, 500),
        content: clampText(s.content, 120000),
        pulpitNotes: clampText(s.pulpitNotes, 8000),
        tags: cleanTags(s.tags),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await sermonBatch.commit();

    // Batch 3: notes referencing created sermons
    const noteBatch = writeBatch(db);
    for (const n of samples.notes) {
      noteBatch.set(doc(db, 'users', uid, 'notes', n.id), {
        ownerId: uid,
        title: clampText(n.title, 160),
        scriptureRef: clampText(n.scriptureRef, 160),
        category: n.category,
        content: clampText(n.content, 40000),
        source: clampText(n.source, 200),
        sermonId: clampText(n.sermonId, 128),
        tags: cleanTags(n.tags),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await noteBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}
