export interface GcpConfig {
  projectId: string;
  location: string;
  dataset: string;
  fhirStore: string;
  bucket: string;
  isLocal: boolean;
}

let cachedConfig: GcpConfig | null = null;

export function getGcpConfig(): GcpConfig {
  if (cachedConfig) return cachedConfig;

  const projectId = process.env.GCP_PROJECT_ID || process.env.GCLOUD_PROJECT || '';
  const location = process.env.GCP_LOCATION || 'us-central1';
  const dataset = process.env.GCP_DATASET_ID || 'nurse-handover';
  const fhirStore = process.env.GCP_FHIR_STORE_ID || 'handover';
  const bucket = process.env.GCP_STORAGE_BUCKET || '';
  const isLocal = !process.env.GCP_PROJECT_ID && !process.env.GCLOUD_PROJECT;

  cachedConfig = { projectId, location, dataset, fhirStore, bucket, isLocal };
  return cachedConfig;
}

export function getFhirBaseUrl(): string {
  const cfg = getGcpConfig();
  return `https://healthcare.googleapis.com/v1/projects/${cfg.projectId}/locations/${cfg.location}/datasets/${cfg.dataset}/fhirStores/${cfg.fhirStore}/fhir`;
}

export function getFhirStorePath(): string {
  const cfg = getGcpConfig();
  return `projects/${cfg.projectId}/locations/${cfg.location}/datasets/${cfg.dataset}/fhirStores/${cfg.fhirStore}`;
}
