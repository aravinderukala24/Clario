import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { SkillLevel, UserProfile } from '../types/clario';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updatePreferences: (prefs: { preferredTheme?: 'dark' | 'light'; preferredLevel?: SkillLevel }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support if this is unexpected.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication yet. Enable Email/Password and Google providers in Firebase Console.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to authentication. Check your connection and retry.';
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
      return 'Your session expired. Please sign in again.';
    default:
      return error instanceof Error ? error.message : 'Unable to complete sign-in. Please try again.';
  }
}

const inFlightProfileEnsures = new Map<string, Promise<UserProfile>>();

async function ensureUserProfileOnce(user: User, preferredName?: string): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const trimmedPreferred = preferredName?.trim() || '';
  const safeName = (
    trimmedPreferred ||
    user.displayName?.trim() ||
    user.email?.split('@')[0]?.trim() ||
    'Learner'
  ).slice(0, 120);
  const rawEmail = user.email?.trim() || '';
  const safeEmail = (rawEmail.length >= 3 ? rawEmail : `${user.uid}@clario.local`).slice(0, 256);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      if (trimmedPreferred && existing.displayName !== trimmedPreferred.slice(0, 120)) {
        const nextName = trimmedPreferred.slice(0, 120);
        await updateDoc(ref, {
          displayName: nextName,
          updatedAt: serverTimestamp(),
        });
        return { ...existing, displayName: nextName };
      }
      return existing;
    }

    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: safeName,
      email: safeEmail,
      preferredTheme: 'dark',
      preferredLevel: 'beginner',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const photo = user.photoURL?.trim();
    if (photo) {
      payload.photoURL = photo.slice(0, 1024);
    }

    try {
      await setDoc(ref, payload);
    } catch (writeErr) {
      // If a concurrent listener/tab created the user profile first, read and return it instead of failing.
      const retrySnap = await getDoc(ref).catch(() => null);
      if (retrySnap?.exists()) {
        return retrySnap.data() as UserProfile;
      }
      throw writeErr;
    }

    const createdSnap = await getDoc(ref);
    return (createdSnap.exists() ? createdSnap.data() : payload) as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

function ensureUserProfile(user: User, preferredName?: string): Promise<UserProfile> {
  const existingPromise = inFlightProfileEnsures.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }
  const promise = ensureUserProfileOnce(user, preferredName).finally(() => {
    inFlightProfileEnsures.delete(user.uid);
  });
  inFlightProfileEnsures.set(user.uid, promise);
  return promise;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const prof = await ensureUserProfile(nextUser);
          setProfile(prof);
        } catch (err) {
          console.error('Failed to load user profile:', err);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const prof = await ensureUserProfile(cred.user);
    setProfile(prof);
  };

  const signUpWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    const prof = await ensureUserProfile(cred.user, name.trim());
    setProfile(prof);
  };

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await ensureUserProfile(cred.user);
    setProfile(prof);
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
  };

  const updatePreferences = async (prefs: {
    preferredTheme?: 'dark' | 'light';
    preferredLevel?: SkillLevel;
  }) => {
    if (!user) return;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...prefs,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, ...prefs } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        logout,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
