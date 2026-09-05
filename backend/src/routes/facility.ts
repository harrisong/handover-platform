import { Router } from 'express';
import { listFacilities, getFacility, createFacility, getFacilityTypes } from '../controllers/facility.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, listFacilities);
router.get('/types', getFacilityTypes);
router.get('/:id', authMiddleware, getFacility);
router.post('/', authMiddleware, createFacility);

export default router;
