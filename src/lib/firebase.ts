import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
  rethrow = false
): FirestoreErrorInfo {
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
  if (rethrow) {
    throw new Error(JSON.stringify(errInfo));
  }
  return errInfo;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on test/connection simply confirms server connectivity under default-deny rules
    return true;
  }
}

export function isGmailAddress(email: string): boolean {
  return /@(gmail|googlemail)\.com$/i.test(email.trim());
}

export function isOperationNotAllowedError(err: unknown): boolean {
  return (err as { code?: string })?.code === 'auth/operation-not-allowed';
}

export function friendlyAuthError(
  err: unknown,
  opts?: { email?: string; action?: 'signin' | 'signup' | 'reset' | 'google' }
): string {
  const code = (err as { code?: string })?.code ?? '';
  const action = opts?.action ?? 'signin';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled in Firebase Console. Enable Authentication → Sign-in method → Email/Password in your Firebase project, or tap "Continue with Google / Gmail" above.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in window was closed before finishing. Tap the button to try again.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Sign-in domain (${host}) needs to be added in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    case 'auth/account-exists-with-different-credential':
      return 'This email already uses another sign-in method. Tap "Continue with Google / Gmail" above or use "Reset password" to set a password.';
    case 'auth/user-not-found':
      if (action === 'reset') {
        return 'No account found with that email address. Switch to "Create Account" to sign up.';
      }
      return 'No account found with that email address. Tap "Create Account" to sign up.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Use "Reset password" below to set or reset your password, or tap "Continue with Google / Gmail" above.';
    case 'auth/email-already-in-use':
      return 'That email address already has an account. Switch to "Sign In", tap "Reset password", or use "Continue with Google / Gmail".';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/missing-email':
    case 'auth/invalid-email':
      return 'Enter a valid email address (e.g. name@gmail.com).';
    case 'auth/missing-password':
      return 'Please enter your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network issue detected. Check your internet connection and retry.';
    default:
      return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  }
}

testConnection();
