import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { useEffect, useState, createContext, useContext } from 'react';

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
}

const AuthContext = createContext<{
  user: CurrentUser | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}>({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      // Dev fallback user
      if (import.meta.env.DEV) {
        const token = btoa(JSON.stringify({ uid: 'dev-nurse-001', name: 'Dev Nurse', facility_type: 'hospital' }));
        localStorage.setItem('firebase-token', token);
        setUser({
          uid: 'dev-nurse-001',
          email: 'dev@nurse.example.com',
          name: 'Dev Nurse',
        });
      }
      return;
    }

    const unsub = onAuthStateChanged(auth, firebaseUser => {
      setLoading(false);
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || firebaseUser.email || '',
          photoURL: firebaseUser.photoURL ?? undefined,
        });
      } else {
        setUser(null);
      }
    });

    return unsub;
  }, []);

  async function login() {
    if (!auth) return;
    await signInWithPopup(auth, GoogleProvider);
  }

  async function logout() {
    if (auth) {
      await firebaseSignOut(auth);
    }
    localStorage.removeItem('firebase-token');
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
