import fhirClient, { FhirClient } from './client.js';
import { FormTemplateSchema } from '../types/index.js';

export interface HandoverFormValues {
  [fieldId: string]: unknown;
}

export interface HandoverMeta {
  facilityName: string;
  facilityType: string;
  patientId: string;
  patientName: string;
  nurseName: string;
  nurseId: string;
  shiftDate: string;
  shiftType: string;
  templateId: string;
  templateName: string;
}

/**
 * Convert handover form data into a FHIR Composition resource.
 * Each template section maps to a Composition.section, and form field
 * values populate the section text / narrative.
 */
export function formToFhirComposition(
  template: FormTemplateSchema,
  values: HandoverFormValues,
  meta: HandoverMeta,
): object {
  const sections = template.sections.map(section => {
    const fieldTexts: string[] = [];

    for (const field of section.fields) {
      const val = values[field.id];
      if (val === undefined || val === null || val === '') continue;

      if (Array.isArray(val)) {
        fieldTexts.push(`<b>${field.label}:</b> ${val.join(', ')}`);
      } else {
        fieldTexts.push(`<b>${field.label}:</b> ${String(val)}`);
      }
    }

    return {
      title: section.title,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: `section-${section.id}`,
            display: section.title,
          },
        ],
      },
      text: {
        status: 'generated',
        div: fieldTexts.length
          ? `<div xmlns="http://www.w3.org/1999/xhtml"><ul>${fieldTexts.map(t => `<li>${t}</li>`).join('')}</ul></div>`
          : `<div xmlns="http://www.w3.org/1999/xhtml"></div>`,
      },
    };
  });

  // Extract structured vitals as Observations for FHIR-native consumers
  const observations: object[] = buildObservations(template, values, meta);

  const composition = {
    resourceType: 'Composition',
    identifier: {
      use: 'official',
      system: `urn:ietf:rfc:3986`,
      value: `urn:uuid:${crypto.randomUUID()}`,
    },
    status: 'final' as const,
    title: `${template.name} — ${meta.patientName}`,
    type: {
      coding: [
        {
          system: 'http://loinc.org',
          code: template.fhir?.compositionType || '114255004',
          display: template.fhir?.compositionTypeName || template.name,
        },
      ],
      text: template.name,
    },
    category: [
      {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/composition-category',
            code: 'shift-report',
            display: 'Shift Report',
          },
        ],
      },
    ],
    subject: {
      reference: `Patient?identifier=${encodeURIComponent(meta.patientId)}`,
      display: meta.patientName,
    },
    encounter: {
      reference: `Encounter?identifier=${encodeURIComponent(meta.facilityName)}`,
      display: `${meta.facilityName}`,
    },
    date: new Date().toISOString(),
      author: [
      {
        reference: `Practitioner?identifier=${encodeURIComponent(meta.nurseId)}`,
        display: meta.nurseName,
      },
    ],
    section: sections,
    // Embed raw form data as a contained resource for easy retrieval
    contained: [
      {
        resourceType: 'Basic',
        code: { coding: [{ system: 'http://example.org', code: 'handover-form-data', display: 'Handover Form Data' }] },
        subject: { reference: `Patient?identifier=${encodeURIComponent(meta.patientId)}` },
        found: true,
        author: [{ reference: `Practitioner?identifier=${encodeURIComponent(meta.nurseId)}` }],
        extension: [
          {
            url: 'http://example.org/fhir/StructureDefinition/handover-form-values',
            valueJson: values,
          },
          {
            url: 'http://example.org/fhir/StructureDefinition/handover-shift-info',
            valueJson: {
              shiftDate: meta.shiftDate,
              shiftType: meta.shiftType,
              templateId: meta.templateId,
              templateName: meta.templateName,
              facilityName: meta.facilityName,
              facilityType: meta.facilityType,
            },
          },
        ],
      },
      ...observations,
    ],
  };

  // FHIR Composition allows only one 'title' — deduplicated below
  return composition as any;
}

/**
 * Build FHIR Observation resources from vital-sign-like fields.
 */
function buildObservations(
  template: FormTemplateSchema,
  values: HandoverFormValues,
  meta: HandoverMeta,
): object[] {
  const observations: object[] = [];
  const now = new Date().toISOString();

  function makeObservation(code: string, display: string, value: number | string, unit: string, status = 'final') {
    observations.push({
      resourceType: 'Observation',
      status,
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs', display: 'Vital Signs' }] }],
      code: { coding: [{ system: 'http://loinc.org', code, display }] },
      subject: { reference: `Patient?identifier=${encodeURIComponent(meta.patientId)}` },
      effectiveDateTime: now,
      valueQuantity: typeof value === 'number'
        ? { value, unit, code: unit }
        : { value: String(value), unit, code: unit },
    });
  }

  // Vital signs — works across Med-Surg and ICU templates
  const timeVal = (values['vitals-time'] || values['icu-vitals-time']) as string | undefined;
  // timeVal is available for extended use (e.g. recording when vitals were taken)
  void timeVal;

  if (values['bp'] && typeof values['bp'] === 'string') {
    const [sys, dia] = (values['bp'] as string).split('/').map(s => parseInt(s.trim(), 10));
    if (!isNaN(sys)) makeObservation('8462-4', 'Diastolic BP', sys, 'mmHg', 'final');
    if (!isNaN(dia)) makeObservation('8489-6', 'Systolic BP', dia, 'mmHg', 'final');
  } else if (values['icu-bp'] && typeof values['icu-bp'] === 'string') {
    const [sys, dias] = (values['icu-bp'] as string).split('/').map(s => parseInt(s.trim(), 10));
    if (!isNaN(sys)) makeObservation('8489-6', 'Systolic BP', sys, 'mmHg', 'final');
    if (!isNaN(dias)) makeObservation('8462-4', 'Diastolic BP', dias, 'mmHg', 'final');
  }

  const hr = parseInt(values['hr'] as string || values['icu-hr'] as string || '', 10);
  if (!isNaN(hr)) makeObservation('8867-4', 'Heart Rate', hr, 'beats/minute');

  const rr = parseInt(values['rr'] as string || values['icu-rr'] as string || '', 10);
  if (!isNaN(rr)) makeObservation('9279-1', 'Respiratory Rate', rr, 'breaths/minute');

  const temp = parseFloat((values['temp'] as string) || (values['icu-temp'] as string) || '');
  if (!isNaN(temp)) makeObservation('8310-5', 'Body Temperature', temp, '°F');

  const spo2 = parseInt(values['o2-sat'] as string || values['icu-o2sat'] as string || '', 10);
  if (!isNaN(spo2)) makeObservation('2708-6', 'Oxygen Saturation', spo2, '%');

  return observations;
}

/**
 * Convert a FHIR Composition resource back to form values + metadata.
 */
export function fhirCompositionToForm(composition: any): { templateId: string; values: HandoverFormValues; meta: HandoverMeta } {
  const contained = composition.contained || [];
  const formDataExt = contained.find((c: any) => c.resourceType === 'Basic')?.extension?.find((e: any) =>
    e.url?.includes('handover-form-values'));
  const shiftExt = contained.find((c: any) => c.resourceType === 'Basic')?.extension?.find((e: any) =>
    e.url?.includes('handover-shift-info'));

  const values = formDataExt ? (formDataExt.valueJson as HandoverFormValues) : {};
  const shiftInfo = shiftExt ? (shiftExt.valueJson as any) : {};

  return {
    templateId: shiftInfo.templateId || 'med-surg',
    values,
    meta: {
      facilityName: shiftInfo.facilityName || '',
      facilityType: shiftInfo.facilityType || '',
      patientId: composition.subject?.reference?.split('=')[1] || '',
      patientName: composition.subject?.display || '',
      nurseName: composition.author?.[0]?.display || '',
      nurseId: composition.author?.[0]?.reference?.split('=')[1] || '',
      shiftDate: shiftInfo.shiftDate || composition.date || '',
      shiftType: shiftInfo.shiftType || '',
      templateId: shiftInfo.templateId || 'med-surg',
      templateName: shiftInfo.templateName || composition.type?.text || '',
    },
  };
}

export async function saveHandover(
  template: FormTemplateSchema,
  values: HandoverFormValues,
  meta: HandoverMeta,
  client: FhirClient = fhirClient,
): Promise<string> {
  const composition = formToFhirComposition(template, values, meta);
  const result = await client.create<any>(composition);
  return result.id;
}

export async function fetchHandover(id: string, client: FhirClient = fhirClient): Promise<any> {
  return client.get<any>('Composition', id);
}

export async function searchHandovers(
  params: { patientId?: string; nurseId?: string; date?: string },
  client: FhirClient = fhirClient,
): Promise<any[]> {
  const searchParams: Record<string, string> = {};
  if (params.patientId) searchParams['subject'] = `Patient?identifier=${encodeURIComponent(params.patientId)}`;
  if (params.nurseId) searchParams['author'] = `Practitioner?identifier=${encodeURIComponent(params.nurseId)}`;
  if (params.date) searchParams['date'] = params.date;

  const result = await client.search<any>('Composition', searchParams);
  return result.entry || [];
}

/**
 * Retention enforcement for FHIR store.
 * Searches all Composition resources for the given patient, sorts by
 * date (descending), and deletes everything beyond the most recent N.
 * Returns the IDs that were deleted (best-effort; partial failures are
 * logged but not thrown so a successful commit is not blocked).
 */
export async function enforceFhirRetention(
  patientId: string,
  retentionN: number,
  client: FhirClient = fhirClient,
): Promise<string[]> {
  if (retentionN < 1) return [];

  const searchParams: Record<string, string> = {};
  if (patientId) searchParams['subject'] = `Patient?identifier=${encodeURIComponent(patientId)}`;

  const bundle = await client.search<any>('Composition', searchParams);
  const all = bundle.entry || [];
  if (all.length <= retentionN) return [];

  all.sort((a, b) => {
    const ad = a.date || '';
    const bd = b.date || '';
    const cmp = bd.localeCompare(ad);
    return cmp !== 0 ? cmp : (b.id || '').localeCompare(a.id || '');
  });

  const toDelete = all.slice(retentionN);
  const deleted: string[] = [];
  for (const resource of toDelete) {
    if (!resource.id) continue;
    try {
      await client.delete('Composition', resource.id);
      deleted.push(resource.id);
    } catch (e) {
      console.warn(`Retention: failed to delete Composition/${resource.id}:`, (e as Error).message);
    }
  }
  return deleted;
}
