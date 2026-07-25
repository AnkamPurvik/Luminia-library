import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, addDoc, Timestamp, doc, getDoc, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { ActivityLog } from '../types';
import toast from 'react-hot-toast';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
}, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);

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
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentUser = auth.currentUser;
  const rawMsg = error instanceof Error ? error.message : String(error);
  const errCode = (error as any)?.code || 'unknown-code';
  
  const errInfo: FirestoreErrorInfo = {
    error: rawMsg,
    operationType,
    path
  };

  console.error(`[Firestore Diagnostic] Operation: ${operationType} | Path: ${path} | Auth UID: ${currentUser?.uid || 'NONE'} | Auth Email: ${currentUser?.email || 'NONE'} | Error Code: ${errCode} | Message:`, rawMsg, error);

  if (rawMsg.includes('permission') || errCode.includes('permission')) {
    toast.error(`Permission Error [${operationType} on ${path || 'resource'}]: Check admin privileges or security rules.`);
  } else {
    toast.error(`${operationType.toUpperCase()} error: ${errInfo.error}`);
  }
  
  throw new Error(errInfo.error);
}

export async function logActivity(log: Omit<ActivityLog, 'id' | 'timestamp'>) {
  try {
    const user = auth.currentUser;
    if (user) {
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (userSnap.exists()) {
        const data = userSnap.data();
        if (data?.preferences?.analyticsOptOut === true) {
          // Analytics opt-out is enabled, skip logging completely
          return;
        }
      }
    }
    await addDoc(collection(db, 'activity_logs'), {
      ...log,
      timestamp: new Date().toISOString(),
      createdAt: Timestamp.now(),
      userId: auth.currentUser?.uid || 'anonymous'
    });
  } catch (err) {
    console.error('Logging error:', err);
  }
}

export async function purgeOldActivityLogs() {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const q = query(
      collection(db, 'activity_logs'),
      where('createdAt', '<', Timestamp.fromDate(thirtyDaysAgo))
    );
    
    const snap = await getDocs(q);
    if (snap.empty) return;
    
    const batch = writeBatch(db);
    snap.forEach(docSnap => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
    console.log(`Successfully auto-purged ${snap.size} activity logs older than 30 days (TTL cleanup).`);
  } catch (err) {
    console.error('Failed to purge old activity logs:', err);
  }
}

export function cleanAuthUrlParams() {
  if (typeof window === 'undefined') return;

  try {
    const sensitiveKeys = ['api_key', 'apiKey', 'token', 'access_token', 'id_token', 'oobCode', 'mode', 'email', 'auth_token'];
    let urlChanged = false;

    // Convert legacy hash routes (e.g., /#/catalog -> /catalog) so reload preserves active route
    if (window.location.hash.startsWith('#/')) {
      const hashPath = window.location.hash.replace(/^#/, '');
      const newUrl = window.location.origin + hashPath;
      window.history.replaceState(null, '', newUrl);
    }

    const currentUrl = new URL(window.location.href);
    sensitiveKeys.forEach((key) => {
      if (currentUrl.searchParams.has(key)) {
        currentUrl.searchParams.delete(key);
        urlChanged = true;
      }
    });

    let hash = currentUrl.hash;
    if (hash.includes('?')) {
      const [routePath, queryString] = hash.split('?');
      const hashParams = new URLSearchParams(queryString);
      sensitiveKeys.forEach((key) => {
        if (hashParams.has(key)) {
          hashParams.delete(key);
          urlChanged = true;
        }
      });
      const remainingHashQuery = hashParams.toString();
      hash = remainingHashQuery ? `${routePath}?${remainingHashQuery}` : routePath;
    }

    if (urlChanged) {
      const cleanedUrl = currentUrl.origin + currentUrl.pathname + (currentUrl.search ? currentUrl.search : '') + hash;
      window.history.replaceState(null, '', cleanedUrl);
    }
  } catch (err) {
    console.error('Failed to sanitize authentication URL parameters:', err);
  }
}
