import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { loadTemplate } from '../templates/loader.js';
import {
  saveHandover,
  fetchHandover,
  searchHandovers,
  enforceFhirRetention,
  HandoverMeta,
  fhirCompositionToForm,
} from '../fhir/handover.js';
import { deidentifyText } from '../services/dlp.js';
import { transcribeHandover, transcribeAudioToText } from '../services/gemini.js';
import { getGcpConfig } from '../config/gcp.js';
import { getRetentionN, isRetentionEnabled } from '../config/retention.js';
import {
  saveLocalHandover,
  fetchLocalHandover,
  searchLocalHandovers,
  deleteLocalHandover,
  enforceLocalRetention,
  localHandoverToComposition,
} from '../store/local.js';
import { detectInteractionsWithFallback, type MedicationInteraction } from '../services/medication-interactions.js';

const useLocal = () => getGcpConfig().isLocal;

export async function createHandover(req: AuthenticatedRequest, res: Response) {
  const { templateId, patientId, patientName, nurseName, nurseId, shiftDate, shiftType, values, facilityName, facilityType } = req.body;

  if (!templateId || !values) {
    return res.status(400).json({ error: 'templateId and values are required' });
  }

  try {
    const template = loadTemplate(templateId);

    const meta: HandoverMeta = {
      facilityName: facilityName || 'Unknown Facility',
      facilityType: facilityType || 'hospital',
      patientId: patientId || 'unknown',
      patientName: patientName || 'Unknown',
      nurseName: nurseName || req.user?.name || 'Unknown Nurse',
      nurseId: nurseId || req.user?.uid || 'unknown',
      shiftDate: shiftDate || new Date().toISOString().split('T')[0],
      shiftType: shiftType || 'day',
      templateId,
      templateName: template.name,
    };

    let handoverId: string;
    let storeType: string;

    if (useLocal()) {
      handoverId = await saveLocalHandover(template, values, meta);
      storeType = 'local';
    } else {
      handoverId = await saveHandover(template, values, meta);
      storeType = 'fhir';
    }

    // Retention: after committing a new shift report, prune older reports
    // for this patient so only the most recent N handovers are retained.
    let prunedIds: string[] = [];
    if (isRetentionEnabled() && meta.patientId && meta.patientId !== 'unknown') {
      const n = getRetentionN();
      try {
        if (useLocal()) {
          prunedIds = await enforceLocalRetention(n);
        } else {
          prunedIds = await enforceFhirRetention(meta.patientId, n);
        }
        if (prunedIds.length > 0) {
          console.log(`Retention: pruned ${prunedIds.length} old handover(s) (keeping latest ${n} per patient)`);
        }
      } catch (e) {
        console.warn('Retention enforcement failed (non-fatal):', (e as Error).message);
      }
    }

    res.status(201).json({
      id: handoverId,
      message: `Handover saved successfully (${storeType === 'fhir' ? 'FHIR store' : 'local store'})`,
      templateId,
      patientName,
      status: 'draft',
      store: storeType,
      retention: {
        enabled: isRetentionEnabled(),
        kept: getRetentionN(),
        prunedIds,
      },
    });
  } catch (e: any) {
    console.error('Create handover error:', e);
    res.status(500).json({ error: e.message });
  }
}

export async function getHandover(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;

  try {
    let composition: any;

    if (useLocal()) {
      const local = await fetchLocalHandover(id);
      composition = localHandoverToComposition(local);
      composition.contained[0].extension.find((e: any) =>
        e.url?.includes('handover-form-values'),
      ).valueJson = local.values;
    } else {
      composition = await fetchHandover(id);
    }

    // Optionally de-identify if requested via query param
    const deidentify = req.query.deidentify === 'true';

    if (deidentify) {
      const deidSections = await Promise.all(
        composition.section.map(async (s: any) => {
          if (s.text?.div) {
            s.text.div = await deidentifyText(s.text.div);
          }
          return s;
        }),
      );
      composition.section = deidSections;
    }

    // Also return the form representation for the UI
    const { templateId, values, meta } = fhirCompositionToForm(composition);

    let interactions: MedicationInteraction[] = [];
    try {
      interactions = await detectInteractionsWithFallback(values);
    } catch {
      // Non-fatal: interactions detection failed
    }

    res.json({
      id,
      resource: composition,
      templateId,
      values,
      meta,
      interactions,
    });
  } catch (e: any) {
    res.status(404).json({ error: e.message });
  }
}

export async function searchHandoversController(req: AuthenticatedRequest, res: Response) {
  try {
    let results: any[];

    if (useLocal()) {
      results = await searchLocalHandovers({
        patientId: req.query.patientId as string,
        nurseId: req.query.nurseId as string,
        date: req.query.date as string,
      });
    } else {
      results = await searchHandovers({
        patientId: req.query.patientId as string,
        nurseId: req.query.nurseId as string,
        date: req.query.date as string,
      });
    }

    const summaries = results.map((comp: any) => ({
      id: comp.id,
      patientName: comp.subject?.display || comp.patientName || '',
      nurseName: comp.author?.[0]?.display || comp.nurseName || '',
      date: comp.date || comp.createdAt || new Date().toISOString(),
      title: comp.title || '',
      status: comp.status,
    }));

    res.json(summaries);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
}

export async function deleteHandover(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;

  try {
    if (useLocal()) {
      await deleteLocalHandover(id);
    } else {
      const { default: fhirClient } = await import('../fhir/client.js');
      await fhirClient.delete('Composition', id);
    }
    res.json({ message: 'Handover deleted' });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
}

export async function voiceToHandover(req: AuthenticatedRequest, res: Response) {
  const { templateId, audioBase64, mimeType } = req.body;

  if (!templateId || !audioBase64) {
    return res.status(400).json({ error: 'templateId and audioBase64 are required' });
  }

  try {
    const template = loadTemplate(templateId);

    // Step 1: Extract structured values from audio using Gemini 1.5 Pro
    const extractedValues = await transcribeHandover(audioBase64, mimeType, template);

    // Step 2: Also produce a raw text transcript (for reference)
    const transcript = await transcribeAudioToText(audioBase64, mimeType);

    res.json({
      templateId,
      values: extractedValues,
      transcript,
      message: 'Audio transcribed and structured via Gemini 1.5 Pro',
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
}
