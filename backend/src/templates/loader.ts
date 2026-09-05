import { FormTemplateSchema } from '../types/index.js';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const TEMPLATES_DIR = join(__dirname, '..', 'templates');
const CUSTOM_TEMPLATES_DIR = join(process.cwd(), 'data', 'custom-templates');

// In-memory cache for custom (user-created) templates.
// In production this is Firestore; this allows multi-facility template customization.
const customTemplates: Map<string, FormTemplateSchema> = new Map();

// Template version history: templateId -> array of versions
const templateVersions: Map<string, { version: number; schema: FormTemplateSchema; createdAt: string }[]> = new Map();

export function ensureCustomDir() {
  try {
    mkdirSync(CUSTOM_TEMPLATES_DIR, { recursive: true });
  } catch {
    // ignore
  }
}

export function loadTemplate(templateId: string): FormTemplateSchema {
  // Check custom templates first (user-created)
  if (customTemplates.has(templateId)) {
    const tmpl = customTemplates.get(templateId)!;
    // If a version is specified in the ID (format: "id@v2"), load that version
    return tmpl;
  }

  // Try custom template from disk
  try {
    const filePath = join(CUSTOM_TEMPLATES_DIR, `${templateId}.json`);
    const content = readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as FormTemplateSchema;
  } catch {
    // Fall through to built-in templates
  }

  // Built-in templates
  const filePath = join(TEMPLATES_DIR, `${templateId}.json`);
  const content = readFileSync(filePath, 'utf-8');
  const schema = JSON.parse(content) as FormTemplateSchema;

  if (!schema.id || !schema.name || !schema.sections) {
    throw new Error(`Template '${templateId}' is missing required fields`);
  }

  return schema;
}

export function loadTemplateVersion(templateId: string, version?: number): FormTemplateSchema {
  const versions = templateVersions.get(templateId);

  if (versions && version) {
    const found = versions.find(v => v.version === version);
    if (found) return found.schema;
  }

  // If version specified, try disk
  if (versions && version === undefined) {
    // Return latest (highest version)
    const latest = versions[versions.length - 1];
    if (latest) return latest.schema;
  }

  return loadTemplate(templateId);
}

export function listTemplates(): FormTemplateSchema[] {
  // Built-in
  const files = readdirSync(TEMPLATES_DIR).filter(f => f.endsWith('.json'));
  const builtIn = files.map(f => loadTemplate(f.replace('.json', '')));

  // Custom
  const custom = Array.from(customTemplates.values());

  return [...builtIn, ...custom];
}

export function listTemplateVersions(templateId: string) {
  const versions = templateVersions.get(templateId);
  if (!versions) {
    // Built-in templates are version 1
    try {
      const schema = loadTemplate(templateId);
      return [{ version: 1, createdAt: schema.version ? `1.0.0` : 'built-in' }];
    } catch {
      return [];
    }
  }
  return versions.map(v => ({ version: v.version, createdAt: v.createdAt }));
}

export function loadTemplateByFacilityType(facilityType: string): FormTemplateSchema | null {
  const all = listTemplates();
  return all.find(t => t.facilityType === facilityType) || all[0] || null;
}

/**
 * Create or update a template. If the template exists, creates a new version
 * preserving the old one. If it doesn't exist, creates version 1.
 */
export function upsertTemplate(
  templateId: string | null,
  schema: Omit<FormTemplateSchema, 'id' | 'version'> & { id?: string; facilityType: string },
): FormTemplateSchema {
  ensureCustomDir();

  const id = templateId || schema.facilityType;
  let newVersion: string;
  let versions = templateVersions.get(id);

  if (versions && versions.length > 0) {
    // New version
    const nextVersion = versions.length + 1;
    newVersion = `${nextVersion}.0.0`;
    versions.push({ version: nextVersion, schema: { ...schema, id, version: newVersion } as FormTemplateSchema, createdAt: new Date().toISOString() });
    templateVersions.set(id, versions);

    // Update latest
    customTemplates.set(id, { ...schema, id, version: newVersion } as FormTemplateSchema);
  } else {
    // First version
    newVersion = '1.0.0';
    const fullSchema: FormTemplateSchema = { ...schema, id, version: newVersion };
    customTemplates.set(id, fullSchema);
    templateVersions.set(id, [{ version: 1, schema: fullSchema, createdAt: new Date().toISOString() }]);

    try {
      const filePath = join(CUSTOM_TEMPLATES_DIR, `${id}.json`);
      writeFileSync(filePath, JSON.stringify(fullSchema, null, 2), 'utf-8');
    } catch {
      // ignore disk write errors
    }
  }

  return customTemplates.get(id)!;
}

export function deleteTemplate(templateId: string): boolean {
  const existed = customTemplates.delete(templateId);
  templateVersions.delete(templateId);

  try {
    const fs = require('fs');
    const filePath = join(CUSTOM_TEMPLATES_DIR, `${templateId}.json`);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // ignore
  }

  return existed;
}

export function getTemplateFieldOptions(templateId: string, fieldId: string) {
  const template = loadTemplate(templateId);
  const field = template.sections.flatMap(s => s.fields).find(f => f.id === fieldId);
  if (!field) throw new Error('Field not found');
  return { id: field.id, label: field.label, options: field.options || [] };
}
