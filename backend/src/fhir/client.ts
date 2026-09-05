import { getFhirBaseUrl, getGcpConfig } from '../config/gcp.js';
import { GoogleAuth } from 'google-auth-library';

const FETCH = globalThis.fetch;

interface FhirResponse {
  id: string;
  resourceType: string;
  [key: string]: unknown;
}

let authToken: string | null = null;
let tokenExpiry: number = 0;

/**
 * Get an OAuth2 access token using Application Default Credentials.
 * Works on Cloud Run, Cloud Functions, and locally with `gcloud auth application-default`.
 */
async function getAuthToken(): Promise<string> {
  const now = Date.now();

  // Reuse cached token if still valid (60s buffer)
  if (authToken && tokenExpiry > now + 60000) {
    return authToken;
  }

  // Priority 1: Explicit access token env var (local testing)
  const envToken = process.env.GCP_FHIR_ACCESS_TOKEN;
  if (envToken) {
    authToken = envToken;
    tokenExpiry = now + 3600000;
    return envToken;
  }

  // Priority 2: Application Default Credentials (ADC)
  const auth = new GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const accessToken = await auth.getAccessToken();
  if (!accessToken) {
    throw new Error('Unable to obtain GCP access token. Set GCP_FHIR_ACCESS_TOKEN or configure ADC.');
  }

  authToken = accessToken;
  tokenExpiry = now + 3600000;
  return accessToken;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAuthToken();
  return {
    'Content-Type': 'application/fhir+json',
    Authorization: `Bearer ${token}`,
  };
}

export class FhirClient {
  private baseUrl: string;
  private cfg = getGcpConfig();

  constructor() {
    this.baseUrl = this.cfg.isLocal ? '' : getFhirBaseUrl();
  }

  async create<T extends FhirResponse>(resource: object): Promise<T> {
    if (this.cfg.isLocal) {
      throw new Error('FHIR client requires GCP configuration. Set GCP_PROJECT_ID.');
    }

    const res = await FETCH(`${this.baseUrl}/${(resource as any).resourceType}`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(resource),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`FHIR create failed: ${res.status} ${txt}`);
    }
    return res.json() as Promise<T>;
  }

  async get<T extends FhirResponse>(resourceType: string, id: string): Promise<T> {
    if (this.cfg.isLocal) {
      throw new Error('FHIR client requires GCP configuration. Set GCP_PROJECT_ID.');
    }

    const res = await FETCH(`${this.baseUrl}/${resourceType}/${id}`, {
      method: 'GET',
      headers: await getAuthHeaders(),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`FHIR get failed: ${res.status} ${txt}`);
    }
    return res.json() as Promise<T>;
  }

  async update<T extends FhirResponse>(resourceType: string, id: string, resource: object): Promise<T> {
    if (this.cfg.isLocal) {
      throw new Error('FHIR client requires GCP configuration. Set GCP_PROJECT_ID.');
    }

    const res = await FETCH(`${this.baseUrl}/${resourceType}/${id}`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
      body: JSON.stringify(resource),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`FHIR update failed: ${res.status} ${txt}`);
    }
    return res.json() as Promise<T>;
  }

  async search<T extends FhirResponse>(resourceType: string, params: Record<string, string> = {}): Promise<{ entry?: T[]; total?: number }> {
    if (this.cfg.isLocal) {
      throw new Error('FHIR client requires GCP configuration. Set GCP_PROJECT_ID.');
    }

    const query = new URLSearchParams(params).toString();
    const url = query
      ? `${this.baseUrl}/${resourceType}?${query}`
      : `${this.baseUrl}/${resourceType}`;

    const res = await FETCH(url, {
      method: 'GET',
      headers: await getAuthHeaders(),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`FHIR search failed: ${res.status} ${txt}`);
    }

    const bundle = await res.json() as { entry?: { resource: T }[]; total?: number };
    return {
      entry: bundle.entry?.map(e => e.resource),
      total: bundle.total,
    };
  }

  async delete(resourceType: string, id: string): Promise<void> {
    if (this.cfg.isLocal) {
      throw new Error('FHIR client requires GCP configuration. Set GCP_PROJECT_ID.');
    }

    const res = await FETCH(`${this.baseUrl}/${resourceType}/${id}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`FHIR delete failed: ${res.status} ${txt}`);
    }
  }
}

export default new FhirClient();
