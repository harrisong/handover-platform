import { Router } from 'express';
import { ensureDefaultClaims, getFirebaseApp } from '../middleware/auth.js';

const router = Router();

/**
 * POST /api/auth/claims
 * Body: { idToken: string }
 *
 * Verifies the Firebase ID token, ensures default custom claims are set on
 * the user, and returns the claims. The frontend should then call
 * getIdToken(true) to force a token refresh and obtain the updated claims.
 */
router.post('/claims', async (req, res) => {
  const { idToken } = req.body;

  if (!idToken) {
    return res.status(400).json({ error: 'idToken is required' });
  }

  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) {
    return res.status(500).json({ error: 'Firebase not initialized' });
  }

  try {
    const decoded = await firebaseApp.auth().verifyIdToken(idToken);

    const wasSet = await ensureDefaultClaims(decoded.uid, decoded.email);

    if (wasSet) {
      return res.json({ claimsSet: true, message: 'Custom claims applied. Refresh your token.' });
    }

    return res.json({ claimsSet: false, message: 'Claims already present.' });
  } catch (error: any) {
    console.error('Claims sync error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
