import { Router } from 'express';
import {
  createHandover,
  getHandover,
  searchHandoversController,
  deleteHandover,
  voiceToHandover,
} from '../controllers/handover.controller.js';
import { authMiddleware, tenantMiddleware } from '../middleware/auth.js';

const router = Router();

// Save a new handover (form data -> FHIR Composition)
router.post('/', authMiddleware, tenantMiddleware, createHandover);

// Voice-to-text parsing via Gemini 1.5 Pro
router.post('/transcribe', authMiddleware, tenantMiddleware, voiceToHandover);

// Search handovers by patient, nurse, or date
router.get('/', authMiddleware, tenantMiddleware, searchHandoversController);

// Get a specific handover by ID
router.get('/:id', authMiddleware, tenantMiddleware, getHandover);

// Delete a handover
router.delete('/:id', authMiddleware, tenantMiddleware, deleteHandover);

export default router;
