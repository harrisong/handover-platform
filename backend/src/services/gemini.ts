import { FormTemplateSchema } from '../types/index.js';
import { getGcpConfig } from '../config/gcp.js';

/**
 * Voice-to-Text & Structured Data Extraction using Gemini 1.5 Pro.
 *
 * The nurse records an audio narration of the patient status. This feeds the
 * audio (base64-encoded) into Gemini 1.5 Pro via the REST API with a structured
 * prompt that asks for key-value pairs organized by template field IDs.
 *
 * Output is a JSON object keyed by fieldId, ready to populate the form.
 */

const GEMINI_API_VERSION = 'v1beta';
const GEMINI_MODEL = 'gemini-1.5-pro';
const BASE_URL = `https://generativelanguage.googleapis.com/${GEMINI_API_VERSION}`;

const SYSTEM_PROMPT = `
You are a medical transcription assistant for nurse shift handovers.

The user has recorded an audio narration of a patient's status during a handover.
Extract the following information and output ONLY valid JSON, keyed by the field
IDs in the template schema.

For fields you cannot find information for, output null.
For vital signs, parse the numeric value (e.g. extract "130" from "130 over 82").
For arrays (multi-select, checkbox), output an array of strings.

Be concise and structured. Do not include any prose, headers, or explanations
outside the JSON object.
`;

function buildTemplateSchemaPrompt(template: FormTemplateSchema): string {
  const fieldInfo = template.sections
    .flatMap(s => s.fields)
    .map(f => `  - ${f.id} (${f.type}): "${f.label}"`)
    .join('\n');

  return `
Here is the handover template schema. Extract values for these fields:

${fieldInfo}

Output JSON with these exact field IDs as keys.
`;
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.GCP_FHIR_ACCESS_TOKEN;
  if (!key) {
    throw new Error('GEMINI_API_KEY or GOOGLE_APPLICATION_CREDENTIALS is required for transcription');
  }
  return key;
}

function isDemoMode(): boolean {
  const cfg = getGcpConfig();
  return cfg.isLocal && !process.env.GEMINI_API_KEY && !process.env.GCP_FHIR_ACCESS_TOKEN;
}

function getMockTranscript(): string {
  return `[Nurse] Good morning. This is a handover for patient Jane Doe in room 304B.
Patient is a 72-year-old female admitted for pneumonia. Vitals are stable: blood pressure 128 over 76, heart rate 82, respiratory rate 18, temperature 98.6, oxygen saturation 96 percent on 2 liters nasal cannula.
Neurologically she is alert and oriented. Cardiac rhythm is normal sinus. Lungs are clear bilaterally. Skin is intact. No new complaints overnight.
Scheduled medications have been given. Labs are pending. Discharge planning is in progress.`;
}

function getMockStructuredValues(templateId: string): Record<string, unknown> {
  const base = {
    name: 'Jane Doe',
    mrn: 'MRN-2024-7891',
    dob: '1952-03-15',
    'room-bed': '304B',
    'admit-date': '2024-09-01',
    'vitals-time': '06:45',
    bp: '128/76',
    hr: '82',
    rr: '18',
    temp: '98.6',
    'o2-sat': '96',
    'o2-device': '2L NC',
    neuro: 'Alert and oriented x3. No acute deficits.',
    cardiac: 'NSR. No chest pain or edema.',
    respiratory: 'Lungs clear bilaterally. No dyspnea.',
    'gi': 'Bowel sounds present. Tolerating regular diet.',
    gu: 'Urine output adequate. Foley in place.',
    'iv-access': 'Right forearm PIV, patent. No infiltration.',
    skin: 'Intact. Braden score 18.',
    drainage: 'No active drains.',
    'critical-labs': 'CBC, BMP pending. No critical values overnight.',
    'scheduled-meds': 'All scheduled medications given on time.',
    'prn-meds': 'None given this shift.',
    'discharge-plan': 'Anticipated discharge in 2-3 days. PT evaluating today.',
    'tasks-today': 'Follow-up labs at 0800. Chest x-ray at 1000.',
    summary: 'Stable overnight. No acute events. Ready for transfer to floor pending bed availability.',
  };

  const icuOverrides = {
    name: 'John Smith',
    mrn: 'ICU-2024-4562',
    dob: '1965-07-22',
    'room-bed': 'ICU 3',
    'admit-date': '2024-09-02',
    diagnosis: 'Septic shock, ARDS',
    'sofa-score': '8 / 4',
    'do-not-resuscitate': 'full',
    'vent-type': 'acvc',
    'vent-settings': 'TV 500mL, RR 16, PEEP 8, FiO2 60%, PS 10',
    'vent-trend-24h': 'Weaning trial at 0400 tolerated well.',
    'art-line': 'pH 7.38, PaCO2 42, PaO2 88, HCO3 24',
    'cannula': 'Trach collar, cuff pressure 25 cmH2O',
    'vaso-drips': 'Norepinephrine 12 mcg/min, titrated down from 16.',
    'hemodynamic-goals': 'MAP > 65. Lactate clearance.',
    'past-hour-params': 'MAP 72, HR 88, CVP 8, urine 45 mL/hr.',
    cvp: '8.0',
    map: '72.0',
    'art-line-details': 'Right radial arterial line, site clean.',
    'cvc-details': 'Left IJ CVC, dressing dry and intact.',
    'piv-details': 'No PIVs.',
    'dialysis-line': 'CRRT catheter in right femoral vein.',
    gcs: '15 / 15 / 6T',
    'neuro-checks': 'Pupils equal and reactive. No seizure activity.',
    sedation: 'RASS 0. Propofol 25 mcg/kg/min. No paralytics.',
    'icu-vitals-time': '06:30',
    'icu-bp': '110/55',
    'icu-hr': '88',
    'icu-rr': '16',
    'icu-temp': '99.2',
    'icu-o2sat': '93',
    'icu-ekgs': 'nsr',
    'icu-critical-labs': 'Lactate 2.1 (down from 4.8), WBC 14.2, Hgb 9.8.',
    'icu-imaging': 'CXR shows bilateral infiltrates improving.',
    'icu-infusion': 'Norepi 12 mcg/min, Propofol 25 mcg/kg/min, Insulin 4 units/hr.',
    'icu-summary': 'Patient remains intubated on AC/VC. Showing gradual improvement. Continue current vent settings. Norepi weaning.',
  };

  const edOverrides = {
    name: 'Maria Garcia',
    mrn: 'ED-2024-3451',
    dob: '1978-11-08',
    age: '45F',
    'chief-complaint': 'Chest pain, onset 2 hours ago while walking',
    'arrival-mode': 'walkin',
    'arrival-time': '14:30',
    'triager-nurse': 'Level 2 / ESI-2',
    'registration-status': 'registered',
    'vitals-initial': '14:30 / 145/92 / 102 / 22 / 16 / 94% RA',
    'critical-findings': 'Diaphoretic. Mild respiratory distress. No JVD. Lungs clear. No peripheral edema.',
    'pain-scale': '7',
    'interventions-ongoing': 'IV access x2, O2 4L NC, 12-lead EKG, Aspirin 324mg, Heparin protocol initiated.',
    'critical-labs': 'Troponin I 0.08 (pending serial), BMP normal, CBC normal.',
    'imaging-findings': 'CXR pending. No acute findings on preliminary.',
    'working-diagnosis': 'ACS vs. PE vs. Aortic dissection. Serial troponins pending.',
    'ed-meds': 'Aspirin 324mg PO, Morphine 4mg IV, Ondansetron 4mg IV.',
    'ed-procedures': 'Central line placed. No procedures yet.',
    'iv-access': '2 PIVs. LR at 125 mL/hr.',
    'disposition-plan': 'admit-icu',
    'pending-results': 'Serial troponins, CT chest/abdomen/pelvis with contrast.',
    'pending-consults': 'Cardiology consulted.',
    'discharge-instructions': 'N/A — admission planned.',
    'ed-summary': '45F with acute chest pain. Vital signs stable with mild tachycardia. EKG shows sinus tachycardia. Serial troponins pending. Cardiology consulted. Planned ICU admission for rule-out MI.',
  };

  if (templateId === 'icu') return { ...base, ...icuOverrides };
  if (templateId === 'ed') return { ...base, ...edOverrides };
  return base;
}

/**
 * Transcribe raw audio to text (Voice-to-Text only).
 */
export async function transcribeAudioToText(audioBase64: string, _mimeType: string): Promise<string> {
  if (isDemoMode()) {
    return getMockTranscript();
  }

  const apiKey = getApiKey();

  const res = await fetch(`${BASE_URL}/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: 'Transcribe the following audio recording of a nurse handover. Output only the transcribed text with speaker labels where distinguishable.',
            },
            {
              inlineData: {
                mimeType: _mimeType || 'audio/wav',
                data: audioBase64,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gemini transcription failed: ${res.status} ${txt}`);
  }

  const data = await res.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return text.trim();
}

/**
 * Extract structured field values from audio narration using Gemini 1.5 Pro.
 * Returns a JSON object keyed by template field IDs.
 */
export async function transcribeHandover(
  audioBase64: string,
  mimeType: string,
  template: FormTemplateSchema,
): Promise<Record<string, unknown>> {
  if (isDemoMode()) {
    return getMockStructuredValues(template.id);
  }

  const apiKey = getApiKey();
  const schemaPrompt = buildTemplateSchemaPrompt(template);

  const res = await fetch(`${BASE_URL}/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            { text: schemaPrompt },
            {
              inlineData: {
                mimeType: mimeType || 'audio/wav',
                data: audioBase64,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gemini structured extraction failed: ${res.status} ${txt}`);
  }

  const data = await res.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

  // Extract JSON from the response (strip markdown fences if present)
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  const jsonStr = jsonMatch ? jsonMatch[1] : text.trim();

  try {
    return JSON.parse(jsonStr);
  } catch {
    console.error('Failed to parse Gemini response as JSON:', text);
    return {};
  }
}
