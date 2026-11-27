import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

/**
 * Primary Firebase App (Firestore + Organiser Auth).
 * Uses the provisioned Firestore project and named database ID.
 */
const app: FirebaseApp = getApps().some((a) => a.name === '[DEFAULT]')
  ? getApp()
  : initializeApp(firebaseConfig);

export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export const auth = getAuth(app);

/**
 * Dedicated Google Workspace OAuth Firebase config provisioned via set_up_oauth
 * for Google Sheets v4 and Google Drive v3 APIs.
 * Public Firebase web client identifiers (non-secret).
 */
const WORKSPACE_OAUTH_CONFIG = {
  projectId: 'gen-lang-client-0791863419',
  appId: '1:115222565730:web:3810bcaaad48f190da923b',
  apiKey: 'AIzaSyAFUBIMnd6MzTLKuDP5Ed6u_tdsQahlg-s',
  authDomain: 'gen-lang-client-0791863419.firebaseapp.com',
  storageBucket: 'gen-lang-client-0791863419.firebasestorage.app',
  messagingSenderId: '115222565730',
};

const WORKSPACE_APP_NAME = 'workspace-oauth';

const workspaceApp: FirebaseApp =
  firebaseConfig.projectId === WORKSPACE_OAUTH_CONFIG.projectId
    ? app
    : getApps().some((a) => a.name === WORKSPACE_APP_NAME)
      ? getApp(WORKSPACE_APP_NAME)
      : initializeApp(WORKSPACE_OAUTH_CONFIG, WORKSPACE_APP_NAME);

export const workspaceAuth =
  workspaceApp === app ? auth : getAuth(workspaceApp);

/**
 * Least-privilege Google Workspace OAuth scopes for Sheets sync & optional Drive folder placement.
 */
export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
] as const;

const organiserAuthProvider = new GoogleAuthProvider();
organiserAuthProvider.setCustomParameters({ prompt: 'select_account' });

const workspaceSheetsProvider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  workspaceSheetsProvider.addScope(scope);
}
workspaceSheetsProvider.setCustomParameters({ prompt: 'consent select_account' });

/**
 * Strictly in-memory OAuth access token cache with explicit expiry tracking.
 * NEVER persisted to localStorage, sessionStorage, or Firestore.
 */
const TOKEN_LIFETIME_MS = 55 * 60 * 1000; // 55-minute conservative window (Google tokens expire at 60m)
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000; // Treat token as expired 1m before boundary

let cachedWorkspaceToken: string | null = null;
let cachedWorkspaceTokenExpiresAt: number | null = null;
let cachedWorkspaceEmail: string | null = null;
let isSigningInOrganiser = false;

export interface WorkspaceTokenState {
  connected: boolean;
  email: string | null;
  expiresAt: number | null;
}

export function getWorkspaceTokenState(): WorkspaceTokenState {
  const token = getValidWorkspaceAccessToken();
  return {
    connected: Boolean(token),
    email: token ? cachedWorkspaceEmail : null,
    expiresAt: token ? cachedWorkspaceTokenExpiresAt : null,
  };
}

export function getValidWorkspaceAccessToken(): string | null {
  if (!cachedWorkspaceToken || !cachedWorkspaceTokenExpiresAt) {
    return null;
  }
  if (Date.now() >= cachedWorkspaceTokenExpiresAt - TOKEN_REFRESH_BUFFER_MS) {
    clearWorkspaceAccessToken();
    return null;
  }
  return cachedWorkspaceToken;
}

export function clearWorkspaceAccessToken(): void {
  cachedWorkspaceToken = null;
  cachedWorkspaceTokenExpiresAt = null;
  cachedWorkspaceEmail = null;
}

export function initOrganiserAuth(
  onAuthChange: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user && !isSigningInOrganiser) {
      clearWorkspaceAccessToken();
    }
    onAuthChange(user);
  });
}

export async function signInOrganiserWithGoogle(): Promise<User> {
  try {
    isSigningInOrganiser = true;
    const result = await signInWithPopup(auth, organiserAuthProvider);
    return result.user;
  } finally {
    isSigningInOrganiser = false;
  }
}

export async function connectGoogleSheetsAccess(): Promise<{
  accessToken: string;
  email: string | null;
  expiresAt: number;
}> {
  const result = await signInWithPopup(workspaceAuth, workspaceSheetsProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error(
      'Google did not return a Sheets access token. Please try connecting again and allow permissions.'
    );
  }
  const expiresAt = Date.now() + TOKEN_LIFETIME_MS;
  cachedWorkspaceToken = credential.accessToken;
  cachedWorkspaceTokenExpiresAt = expiresAt;
  cachedWorkspaceEmail = result.user.email ?? null;
  return {
    accessToken: cachedWorkspaceToken,
    email: cachedWorkspaceEmail,
    expiresAt,
  };
}

export async function signOutOrganiser(): Promise<void> {
  clearWorkspaceAccessToken();
  await signOut(auth);
  if (workspaceAuth !== auth && workspaceAuth.currentUser) {
    try {
      await signOut(workspaceAuth);
    } catch {
      // Ignore secondary sign-out cleanup errors
    }
  }
}

// ============================================================================
// Firestore Startup Connectivity Validation & Structured Error Handling
// ============================================================================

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
  path: string | null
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

export function getFirebaseProjectMetadata(): {
  projectId: string;
  databaseId: string;
} {
  return {
    projectId: firebaseConfig.projectId,
    databaseId: firebaseConfig.firestoreDatabaseId ?? '(default)',
  };
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
