import { DlpServiceClient } from '@google-cloud/dlp';
import { getGcpConfig } from '../config/gcp.js';

/**
 * Cloud DLP (Data Loss Prevention) service.
 *
 * Masks PHI (Protected Health Information) before generating final shift
 * summaries or storing data that will be viewed by non-clinical staff.
 *
 * Per HIPAA requirements, identifiers like names, MRNs, phone numbers,
 * addresses, and dates (other than year) are de-identified.
 */

const INFO_TYPES: { name: string }[] = [
  { name: 'FIRST_NAME' },
  { name: 'LAST_NAME' },
  { name: 'PATIENT_NAME' },
  { name: 'PERSON_NAME' },
  { name: 'EMAIL_ADDRESS' },
  { name: 'PHONE_NUMBER' },
  { name: 'MEDICAL_RECORD_NUMBER' },
  { name: 'SOCIAL_SECURITY_NUMBER' },
  { name: 'ADDRESS' },
  { name: 'DATE_OF_BIRTH' },
  { name: 'AGE' },
  { name: 'IP_ADDRESS' },
  { name: 'URL' },
];

let dlpClient: DlpServiceClient | null = null;

function getClient(): DlpServiceClient {
  if (!dlpClient) {
    dlpClient = new DlpServiceClient();
  }
  return dlpClient;
}

/**
 * De-identify (mask) PHI in a text string.
 * Replaces sensitive info with its infoType name (e.g. [PERSON_NAME]).
 */
export async function deidentifyText(text: string): Promise<string> {
  const cfg = getGcpConfig();

  if (!cfg.projectId) {
    // Local fallback: simple regex-based masking
    return deidentifyTextLocal(text);
  }

  const client = getClient();
  const item = { value: text };

  const request: any = {
    parent: `projects/${cfg.projectId}/locations/global`,
    deidentifyConfig: {
      infoTypeTransforms: {
        transforms: [
          {
            primitiveTransformation: {
              replaceWithInfoTypeConfig: {},
            },
          },
        ],
      },
    },
    inspectConfig: {
      infoTypes: INFO_TYPES,
      includeQuote: true,
    },
    item,
  };

  const response = (await client.deidentifyContent(request))[0] as any;
  return response.item?.value || text;
}

/**
 * Inspect text for PHI — returns which info types were found.
 */
export async function inspectText(text: string): Promise<any[]> {
  const cfg = getGcpConfig();

  if (!cfg.projectId) {
    return [];
  }

  const client = getClient();
  const item = { value: text };

  const request: any = {
    parent: `projects/${cfg.projectId}/locations/global`,
    inspectConfig: {
      infoTypes: INFO_TYPES,
      includeQuote: true,
    },
    item,
  };

  const response = (await client.inspectContent(request))[0] as any;
  return response.result?.findings || [];
}

/**
 * Simple local regex-based de-identification for development.
 * This is NOT HIPAA-compliant and is only for local testing.
 */
function deidentifyTextLocal(text: string): string {
  const replacements: [RegExp, string][] = [
    [/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]'],
    [/\b\d{3}-\d{3}-\d{4}\b/g, '[PHONE]'],
    [/\b[A-Z]{2}\d{6,10}\b/g, '[MRN]'],
    [/\b\d{3} \d{2}\d{2}\b/g, '[ZIP]'],
  ];

  let result = text;
  for (const [regex, replacement] of replacements) {
    result = result.replace(regex, replacement);
  }
  return result;
}
