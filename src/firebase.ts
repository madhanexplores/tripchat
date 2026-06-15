import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const isFirebaseConfigured = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey.trim() !== "");

let appInstance: any = null;
let authInstance: any = null;
let dbInstance: any = null;

if (isFirebaseConfigured) {
  try {
    const apps = getApps();
    appInstance = apps.length === 0 ? initializeApp(firebaseConfig) : apps[0];
    dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId || '(default)');
    authInstance = getAuth(appInstance);
  } catch (error) {
    console.warn("Failed to initialize Firebase SDK:", error);
  }
}

export const app = appInstance;
export const db = dbInstance;
export const auth = authInstance;

// Perform initial connection test request if configured, as instructed in guidelines
async function testConnection() {
  if (isFirebaseConfigured && db) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      console.log("Firebase connection test succeeded.");
    } catch (error: any) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration: Client appears to be offline.");
      } else {
        console.warn("Firebase connection test warning (can be ignored if DB is empty):", error.message);
      }
    }
  }
}

testConnection();

// Define error format for rules testing and debugging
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
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentAuth = authInstance;
  const errMsg = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: currentAuth?.currentUser?.uid || null,
      email: currentAuth?.currentUser?.email || null,
      emailVerified: currentAuth?.currentUser?.emailVerified || null,
      isAnonymous: currentAuth?.currentUser?.isAnonymous || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error Info: ', JSON.stringify(errInfo));

  // Determine if it is a permissions-based error (Missing or insufficient permissions / permission-denied)
  const isPermissionError = errMsg.toLowerCase().includes('permission') || 
                            errMsg.toLowerCase().includes('insufficient') ||
                            errMsg.toLowerCase().includes('unauthorized') ||
                            errMsg.toLowerCase().includes('denied');

  if (isPermissionError) {
    throw new Error(JSON.stringify(errInfo));
  } else {
    console.warn(`Firestore Info: Suppressed fatal throw for non-permission error: "${errMsg}" during ${operationType} on ${path}`);
  }
}
