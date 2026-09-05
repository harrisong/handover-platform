import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { useEffect, useState, createContext, useContext } from 'react';
import { api, setTokenProvider } from './api';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

const app = firebaseConfig.apiKey
  ? initializeApp(firebaseConfig)
  : null;

const auth = app ? getAuth(app) : null;

const GoogleProvider = new GoogleAuthProvider();

export interface CurrentUser {
  uid: string;
  email: string | null;
  name: string;
  photoURL?: string;
  facility_type?: string;
  role?: string;
  permissions?: string[];
}

interface AuthContextValue {
  user: CurrentUser | null;
  loading: boolean;
  login: () => Promise<void>;
  loginDev: () => void;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {},
  loginDev: () => {},
  logout: async () => {},
  getIdToken: async () => null,
});

const TOKEN_STORAGE_KEY = 'firebase-token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Provide the token provider to the API client so it can always
  // retrieve a fresh Firebase ID token (with claims) per request.
  useEffect(() => {
    setTokenProvider(getIdTokenInternal);
  }, []);

  async function getIdTokenInternal(): Promise<string | null> {
    if (auth && auth.currentUser) {
      return auth.currentUser.getIdToken(true);
    }
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async firebaseUser => {
      setLoading(false);
      if (firebaseUser) {
        const idToken = await firebaseUser.getIdToken();
        localStorage.setItem(TOKEN_STORAGE_KEY, idToken);
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || firebaseUser.email || '',
          photoURL: firebaseUser.photoURL ?? undefined,
        });
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setUser(null);
      }
    });

    return unsub;
  }, []);

  async function login() {
    if (!auth) return;
    const result = await signInWithPopup(auth, GoogleProvider);
    const firebaseUser = result.user;

    // Verify claims with backend, then force a token refresh to pick up claims
    const idToken = await firebaseUser.getIdToken();
    try {
      await api.post('/auth/claims', { idToken });
      const refreshedToken = await firebaseUser.getIdToken(true);
      localStorage.setItem(TOKEN_STORAGE_KEY, refreshedToken);
    } catch {
      // Claims sync failed — proceed with the basic token
      localStorage.setItem(TOKEN_STORAGE_KEY, idToken);
      console.warn('Could not sync Firebase custom claims; proceeding with basic auth.');
    }

    setUser({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      name: firebaseUser.displayName || firebaseUser.email || '',
      photoURL: firebaseUser.photoURL ?? undefined,
    });
  }

  function loginDev() {
    const devUser: CurrentUser = {
      uid: 'dev-nurse-001',
      email: 'dev@nurse.example.com',
      name: 'Dev Nurse',
      facility_type: 'hospital',
      role: 'nurse',
      permissions: ['read', 'write'],
    };
    const token = btoa(JSON.stringify(devUser));
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setUser(devUser);
  }

  async function logout() {
    if (auth) {
      await firebaseSignOut(auth);
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  }

  async function getIdToken(): Promise<string | null> {
    if (auth && auth.currentUser) {
      return auth.currentUser.getIdToken(true);
    }
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, loginDev, logout, getIdToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
