import admin from 'firebase-admin';
import { Request, Response, NextFunction } from 'express';

let firebaseApp: admin.app.App | null = null;

export function initializeFirebase() {
  if (firebaseApp) return firebaseApp;

  const projectId = process.env.GCP_PROJECT_ID || process.env.GCLOUD_PROJECT;
  if (!projectId) return null;

  firebaseApp = admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId,
    storageBucket: process.env.GCP_STORAGE_BUCKET ? `${process.env.GCP_STORAGE_BUCKET}.appspot.com` : undefined,
  });
  return firebaseApp;
}

export function getFirebaseApp() {
  return firebaseApp;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    name?: string;
    facilityId?: string;
    role?: string;
    // Custom claims from Firebase Auth
    facility_type?: string;
    permissions?: string[];
  };
}

export interface UserClaims {
  facility_id: string;
  facility_type: string;
  role: string;
  permissions: string[];
}

const DEFAULT_CLAIMS: UserClaims = {
  facility_id: 'fac-dev-001',
  facility_type: 'hospital',
  role: 'nurse',
  permissions: ['read', 'write'],
};

/**
 * Set custom claims on a Firebase user. Used after first sign-in to
 * establish tenant/role information that the auth middleware reads.
 */
export async function setUserClaims(uid: string, claims: UserClaims): Promise<void> {
  if (!firebaseApp) {
    throw new Error('Firebase not initialized');
  }
  await firebaseApp.auth().setCustomUserClaims(uid, claims);
}

/**
 * Ensure a user has default claims. If the user already has a role claim,
 * does nothing. Returns true if claims were set, false if they already existed.
 */
export async function ensureDefaultClaims(uid: string, _email?: string): Promise<boolean> {
  if (!firebaseApp) return false;

  const user = await firebaseApp.auth().getUser(uid);
  const existing = user.customClaims as UserClaims | undefined;

  if (existing && existing.role) {
    return false;
  }

  await firebaseApp.auth().setCustomUserClaims(uid, DEFAULT_CLAIMS);
  return true;
}

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // In local/development mode, allow a bypass header or default user
    const isDev = !process.env.GCP_PROJECT_ID && process.env.NODE_ENV !== 'production';
    if (isDev) {
      req.user = {
        uid: 'dev-nurse-001',
        email: 'dev@nurse.example.com',
        name: 'Dev Nurse',
        facilityId: 'fac-dev-001',
        facility_type: 'hospital',
        role: 'nurse',
        permissions: ['read', 'write'],
      };
      return next();
    }
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const idToken = authHeader.substring(7);

  try {
    if (!firebaseApp) {
      const isDev = !process.env.GCP_PROJECT_ID && process.env.NODE_ENV !== 'production';
      if (isDev) {
        req.user = {
          uid: 'dev-nurse-001',
          email: 'dev@nurse.example.com',
          name: 'Dev Nurse',
          facilityId: 'fac-dev-001',
          facility_type: 'hospital',
          role: 'nurse',
          permissions: ['read', 'write'],
        };
        return next();
      }
      throw new Error('Firebase not initialized');
    }

    const decodedToken = await firebaseApp.auth().verifyIdToken(idToken);

    // Extract custom claims for tenant isolation
    const claims = decodedToken as admin.auth.DecodedIdToken & {
      facility_id?: string;
      facility_type?: string;
      role?: string;
      permissions?: string[];
    };

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name || decodedToken.email,
      facilityId: claims.facility_id,
      facility_type: claims.facility_type,
      role: claims.role || 'nurse',
      permissions: claims.permissions || ['read'],
    };
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
}

// Middleware that enforces tenant isolation: a nurse can only see
// handovers from their own facility.
export function tenantMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  if (!req.user?.facilityId) {
    return res.status(403).json({ error: 'Facility not assigned to user' });
  }
  next();
}
