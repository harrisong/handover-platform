import { Request, Response } from 'express';
import {
  loadTemplate,
  listTemplates,
  loadTemplateByFacilityType,
  loadTemplateVersion,
  listTemplateVersions,
  upsertTemplate,
  deleteTemplate,
  getTemplateFieldOptions,
} from '../templates/loader.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export async function listAllTemplates(req: Request, res: Response) {
  const templates = listTemplates();
  res.json(templates);
}

export async function getTemplate(req: Request<{ id: string }>, res: Response) {
  try {
    const version = req.query.version ? parseInt(req.query.version as string, 10) : undefined;
    const template = version
      ? loadTemplateVersion(req.params.id, version)
      : loadTemplate(req.params.id);
    res.json(template);
  } catch (e: any) {
    res.status(404).json({ error: e.message });
  }
}

export async function getTemplateVersions(req: Request<{ id: string }>, res: Response) {
  const versions = listTemplateVersions(req.params.id);
  res.json(versions);
}

export async function getByFacilityType(req: Request, res: Response) {
  const template = loadTemplateByFacilityType(req.params.facilityType);
  if (!template) {
    return res.status(404).json({ error: 'No template found for facility type' });
  }
  res.json(template);
}

export async function getFieldOptions(req: Request<{ id: string; field: string }>, res: Response) {
  try {
    const opts = getTemplateFieldOptions(req.params.id, req.params.field);
    res.json(opts);
  } catch (e: any) {
    res.status(404).json({ error: e.message });
  }
}

export async function createTemplate(req: AuthenticatedRequest, res: Response) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can create templates' });
  }

  const { id, name, description, facilityType, sections } = req.body;
  if (!name || !facilityType || !sections) {
    return res.status(400).json({ error: 'name, facilityType, and sections are required' });
  }

  const schema = { id, name, description, facilityType, sections, fhir: (req.body as any).fhir };
  const template = upsertTemplate(id || null, schema);
  res.status(201).json(template);
}

export async function updateTemplate(req: AuthenticatedRequest, res: Response) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can update templates' });
  }

  const { name, description, sections, fhir } = req.body;
  if (!name || !sections) {
    return res.status(400).json({ error: 'name and sections are required' });
  }

  try {
    const existing = loadTemplate(req.params.id);
    const schema = { id: existing.id, name, description, facilityType: existing.facilityType, sections, fhir };
    const updated = upsertTemplate(req.params.id, schema);
    res.json(updated);
  } catch (e: any) {
    res.status(404).json({ error: e.message });
  }
}

export async function removeTemplate(req: AuthenticatedRequest, res: Response) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can delete templates' });
  }

  const deleted = deleteTemplate(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Template not found or is built-in' });
  }
  res.json({ message: 'Template deleted' });
}
