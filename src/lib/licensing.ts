import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ADMIN_EMAIL,
  type LicenseKey,
  type LicensePlan,
  type LicenseStatus,
  type PaidLicensePlan,
  type UserLicense,
} from '../types';

export const DAY_MS = 24 * 60 * 60 * 1000;

export function isAdminUser(user: { email?: string | null; emailVerified?: boolean } | null): boolean {
  return Boolean(user?.emailVerified && user?.email?.toLowerCase() === ADMIN_EMAIL);
}

export function timestampToMillis(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'object' && 'toMillis' in (val as object)) {
    return (val as Timestamp).toMillis();
  }
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (typeof val === 'number') return val;
  return null;
}

export function isLicenseCurrentlyActive(license: UserLicense | null): boolean {
  if (!license || license.status !== 'active') return false;
  if (license.plan === 'lifetime') return true;
  const expiresMs = timestampToMillis(license.expiresAt);
  if (!expiresMs) return false;
  return expiresMs > Date.now();
}

export function getRemainingDays(license: UserLicense | null): number | null {
  if (!license || license.plan === 'lifetime') return null;
  const expiresMs = timestampToMillis(license.expiresAt);
  if (!expiresMs) return 0;
  return Math.max(0, Math.ceil((expiresMs - Date.now()) / DAY_MS));
}

export function formatLicenseDate(val: unknown): string {
  const ms = timestampToMillis(val);
  if (!ms) return 'Illimité';
  return new Date(ms).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function makePlanExpiry(plan: LicensePlan): Timestamp | null {
  if (plan === 'lifetime') return null;
  const days = plan === 'trial_7d' ? 7 : plan === 'monthly' ? 30 : 365;
  return Timestamp.fromMillis(Date.now() + days * DAY_MS);
}

function randomCodeSegment(length: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function generateActivationCode(plan: PaidLicensePlan): string {
  const prefix = plan === 'monthly' ? 'M' : plan === 'annual' ? 'A' : 'V';
  return `CHAIRE-${prefix}-${randomCodeSegment(4)}-${randomCodeSegment(4)}`;
}

export async function fetchUserLicense(uid: string): Promise<UserLicense | null> {
  const path = `licenses/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'licenses', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserLicense;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function startFreeTrial(uid: string, holderLabel: string): Promise<UserLicense> {
  const path = `licenses/${uid}`;
  const expiresAt = makePlanExpiry('trial_7d');
  const payload = {
    ownerId: uid,
    plan: 'trial_7d' as LicensePlan,
    status: 'active' as LicenseStatus,
    keyUsed: '',
    holderLabel: (holderLabel || '').trim().slice(0, 120),
    startedAt: serverTimestamp(),
    expiresAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'licenses', uid), payload);
    return {
      ...payload,
      startedAt: new Date().toISOString(),
      expiresAt: expiresAt ? expiresAt.toDate().toISOString() : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function redeemLicenseKey(
  uid: string,
  holderLabel: string,
  rawCode: string,
): Promise<UserLicense> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9-]{8,64}$/.test(code)) {
    throw new Error('Format de clé invalide. Exemple : CHAIRE-A-XXXX-XXXX.');
  }

  const keyRef = doc(db, 'licenseKeys', code);
  const keySnap = await getDoc(keyRef).catch((err) => {
    handleFirestoreError(err, OperationType.GET, `licenseKeys/${code}`);
  });

  if (!keySnap.exists()) {
    throw new Error('Clé de licence introuvable. Vérifiez la saisie et réessayez.');
  }

  const keyData = keySnap.data() as LicenseKey;
  if (keyData.status === 'redeemed') {
    throw new Error('Cette clé a déjà été utilisée.');
  }
  if (keyData.status === 'revoked') {
    throw new Error('Cette clé a été révoquée.');
  }

  const existingLicenseSnap = await getDoc(doc(db, 'licenses', uid)).catch((err) => {
    handleFirestoreError(err, OperationType.GET, `licenses/${uid}`);
  });

  const expiresAt = makePlanExpiry(keyData.plan);
  const label = (holderLabel || '').trim().slice(0, 120);

  const batch = writeBatch(db);
  if (existingLicenseSnap.exists()) {
    batch.update(doc(db, 'licenses', uid), {
      plan: keyData.plan,
      status: 'active',
      keyUsed: code,
      holderLabel: label,
      startedAt: serverTimestamp(),
      expiresAt,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(doc(db, 'licenses', uid), {
      ownerId: uid,
      plan: keyData.plan,
      status: 'active',
      keyUsed: code,
      holderLabel: label,
      startedAt: serverTimestamp(),
      expiresAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(keyRef, {
    status: 'redeemed',
    redeemedBy: uid,
    redeemedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      ownerId: uid,
      plan: keyData.plan,
      status: 'active',
      keyUsed: code,
      holderLabel: label,
      startedAt: new Date().toISOString(),
      expiresAt: expiresAt ? expiresAt.toDate().toISOString() : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `licenses/${uid}`);
  }
}

// Admin Operations
export async function adminLoadLicenseKeys(): Promise<LicenseKey[]> {
  try {
    const q = query(collection(db, 'licenseKeys'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as LicenseKey)
      .sort((a, b) => (timestampToMillis(b.createdAt) || 0) - (timestampToMillis(a.createdAt) || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'licenseKeys');
  }
}

export async function adminLoadAllLicenses(): Promise<UserLicense[]> {
  try {
    const q = query(collection(db, 'licenses'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as UserLicense)
      .sort((a, b) => (timestampToMillis(b.updatedAt) || 0) - (timestampToMillis(a.updatedAt) || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'licenses');
  }
}

export async function adminCreateLicenseKey(
  adminUid: string,
  plan: PaidLicensePlan,
  buyerLabel: string,
): Promise<LicenseKey> {
  const code = generateActivationCode(plan);
  const payload = {
    code,
    plan,
    status: 'available' as const,
    buyerLabel: buyerLabel.trim().slice(0, 140),
    redeemedBy: '',
    redeemedAt: null,
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'licenseKeys', code), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `licenseKeys/${code}`);
  }
}

export async function adminUpdateKeyStatus(
  code: string,
  status: 'available' | 'revoked',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'licenseKeys', code), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `licenseKeys/${code}`);
  }
}

export async function adminSetUserLicense(
  targetUid: string,
  plan: LicensePlan,
  status: LicenseStatus,
  holderLabel: string,
): Promise<void> {
  const uid = targetUid.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    throw new Error('Identifiant utilisateur (UID) invalide.');
  }
  const ref = doc(db, 'licenses', uid);
  const existingSnap = await getDoc(ref).catch((err) => {
    handleFirestoreError(err, OperationType.GET, `licenses/${uid}`);
  });
  const expiresAt = makePlanExpiry(plan);
  const label = holderLabel.trim().slice(0, 120);

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        plan,
        status,
        holderLabel: label,
        startedAt: serverTimestamp(),
        expiresAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        plan,
        status,
        keyUsed: '',
        holderLabel: label,
        startedAt: serverTimestamp(),
        expiresAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `licenses/${uid}`);
  }
}
