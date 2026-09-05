import { FormTemplateSchema } from '../types/index.js';
import { HandoverMeta } from '../fhir/handover.js';
import { getGcpConfig } from '../config/gcp.js';

/**
 * In-memory handover store for local development/demo mode.
 * When deployed on GCP, data is stored in the Cloud Healthcare FHIR API instead.
 */

interface StoredHandover {
  id: string;
  templateId: string;
  facilityName: string;
  facilityType: string;
  patientId: string;
  patientName: string;
  nurseId: string;
  nurseName: string;
  shiftDate: string;
  shiftType: string;
  values: Record<string, unknown>;
  meta: HandoverMeta;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const store = new Map<string, StoredHandover>();
let nextId = 1;

export async function isLocalMode(): Promise<boolean> {
  return getGcpConfig().isLocal;
}

export async function saveLocalHandover(
  template: FormTemplateSchema,
  values: Record<string, unknown>,
  meta: HandoverMeta,
): Promise<string> {
  const id = `ho-${nextId++}`;
  const handover: StoredHandover = {
    id,
    templateId: template.id,
    facilityName: meta.facilityName,
    facilityType: meta.facilityType,
    patientId: meta.patientId,
    patientName: meta.patientName,
    nurseId: meta.nurseId,
    nurseName: meta.nurseName,
    shiftDate: meta.shiftDate,
    shiftType: meta.shiftType,
    values,
    meta,
    status: 'final',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.set(id, handover);
  return id;
}

export async function fetchLocalHandover(id: string): Promise<StoredHandover> {
  const handover = store.get(id);
  if (!handover) {
    throw new Error(`Handover ${id} not found`);
  }
  return handover;
}

export async function searchLocalHandovers(params: {
  patientId?: string;
  nurseId?: string;
  date?: string;
}): Promise<StoredHandover[]> {
  return Array.from(store.values()).filter(h => {
    if (params.patientId && h.patientId !== params.patientId) return false;
    if (params.nurseId && h.nurseId !== params.nurseId) return false;
    if (params.date && !h.shiftDate.startsWith(params.date)) return false;
    return true;
  });
}

export async function deleteLocalHandover(id: string): Promise<void> {
  store.delete(id);
}

/**
 * Retention enforcement for local store.
 * Returns the list of deleted handover IDs (for logging/audit).
 * Keeps the most recent N handovers per patient; deletes older ones.
 * Sorting key is createdAt (ISO timestamp); ties broken by id for stability.
 */
export async function enforceLocalRetention(retentionN: number): Promise<string[]> {
  if (retentionN < 1) return [];

  const byPatient = new Map<string, StoredHandover[]>();
  for (const h of store.values()) {
    const list = byPatient.get(h.patientId) || [];
    list.push(h);
    byPatient.set(h.patientId, list);
  }

  const deleted: string[] = [];
  for (const list of byPatient.values()) {
    if (list.length <= retentionN) continue;
    list.sort((a, b) => {
      const cmp = b.createdAt.localeCompare(a.createdAt);
      return cmp !== 0 ? cmp : b.id.localeCompare(a.id);
    });
    const toDelete = list.slice(retentionN);
    for (const h of toDelete) {
      store.delete(h.id);
      deleted.push(h.id);
    }
  }
  return deleted;
}

export function localHandoverToComposition(h: StoredHandover): any {
  return {
    resourceType: 'Composition',
    id: h.id,
    status: h.status,
    title: `${h.templateId} — ${h.patientName}`,
    type: { coding: [{ display: h.templateId }] },
    subject: { display: h.patientName, reference: `Patient?identifier=${h.patientId}` },
    author: [{ display: h.nurseName, reference: `Practitioner?identifier=${h.nurseId}` }],
    date: h.createdAt,
    section: [],
    contained: [
      {
        resourceType: 'Basic',
        extension: [
          { url: 'http://example.org/fhir/StructureDefinition/handover-form-values', valueJson: h.values },
          {
            url: 'http://example.org/fhir/StructureDefinition/handover-shift-info',
            valueJson: {
              shiftDate: h.shiftDate,
              shiftType: h.shiftType,
              templateId: h.templateId,
              templateName: h.templateId,
              facilityName: h.facilityName,
              facilityType: h.facilityType,
            },
          },
        ],
      },
    ],
  };
}
