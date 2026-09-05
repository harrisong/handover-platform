import { Router } from 'express';
import { checkInteractions } from '../services/drugs-com.js';

const router = Router();

router.post('/check', async (req, res) => {
  try {
    const { drugs } = req.body;

    if (!drugs || !Array.isArray(drugs) || drugs.length < 2) {
      return res.status(400).json({
        error: 'At least 2 drug names are required in the "drugs" array',
      });
    }

    try {
      const report = await checkInteractions(drugs);
      return res.json(report);
    } catch (e: any) {
      if (e.message.includes('Drugs.com is blocking')) {
        return res.status(503).json({
          error: 'Drugs.com is currently blocking automated requests. Please try again later or use the local interaction database.',
          fallback: 'local',
        });
      }
      throw e;
    }
  } catch (e: any) {
    console.error('Drug interaction check error:', e);
    res.status(500).json({ error: e.message || 'Failed to check drug interactions' });
  }
});

export default router;
