import { Router } from 'express';
import {
  listAllTemplates,
  getTemplate,
  getTemplateVersions,
  getByFacilityType,
  getFieldOptions,
  createTemplate,
  updateTemplate,
  removeTemplate,
} from '../controllers/template.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Public (read-only) routes
router.get('/', listAllTemplates);
router.get('/by-facility-type/:facilityType', getByFacilityType);
router.get('/:id/versions', getTemplateVersions);
router.get('/:id', getTemplate);
router.get('/:id/fields/:field/options', getFieldOptions);

// Admin (write) routes — require auth + admin role
router.post('/', authMiddleware, createTemplate);
router.put('/:id', authMiddleware, updateTemplate);
router.delete('/:id', authMiddleware, removeTemplate);

export default router;
