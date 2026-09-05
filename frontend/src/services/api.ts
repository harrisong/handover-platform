import { FormTemplateSchema, Facility } from '../types/form';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

let getToken: (() => Promise<string | null>) | null = null;

/**
 * The auth provider calls this at startup so the API client always
 * retrieves a fresh Firebase ID token (with claims) for every request.
 */
export function setTokenProvider(fn: () => Promise<string | null>) {
  getToken = fn;
}

async function getAuthToken(): Promise<string | null> {
  if (getToken) {
    return getToken();
  }
  return localStorage.getItem('firebase-token');
}

class ApiClient {
  private async getHeaders(): Promise<HeadersInit> {
    const token = await getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async get<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: await this.getHeaders(),
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: await this.getHeaders(),
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
  }

  async put<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PUT',
      headers: await this.getHeaders(),
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
  }

  async del<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'DELETE',
      headers: await this.getHeaders(),
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
  }
}

export const api = new ApiClient();

export const facilitiesApi = {
  list: () => api.get<Facility[]>('/facilities'),
  get: (id: string) => api.get<Facility>(`/facilities/${id}`),
  types: () => api.get<string[]>('/facilities/types'),
  create: (data: Partial<Facility>) => api.post<Facility>('/facilities', data),
};

export const templatesApi = {
  list: () => api.get<FormTemplateSchema[]>('/templates'),
  get: (id: string) => api.get<FormTemplateSchema>(`/templates/${id}`),
  getByFacilityType: (type: string) =>
    api.get<FormTemplateSchema>(`/templates/by-facility-type/${type}`),
};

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

export interface HandoverSummary {
  id: string;
  patientName: string;
  nurseName: string;
  date: string;
  title: string;
  status: string;
}

export interface HandoverDetail {
  id: string;
  resource: any;
  templateId: string;
  values: HandoverFormValues;
  meta: HandoverMeta;
  interactions?: MedicationInteraction[];
}

export interface MedicationInteraction {
  drugA: string;
  drugB: string;
  severity: 'mild' | 'moderate' | 'severe';
  effect: string;
  recommendation: string;
}

export interface TranscribeResponse {
  templateId: string;
  values: HandoverFormValues;
  transcript: string;
  message: string;
}

export interface InteractionReport {
  inputDrugs: Array<{
    input: string;
    resolved: {
      type: string;
      ddcId: number;
      brandNameId: number;
      name: string;
      genericName: string;
      activeIngredients: string[];
      drugListToken: string;
    };
  }>;
  reportUrl: string;
  canonicalUrl: string;
  interactions: {
    drug_drug: Array<{
      type: string;
      severity: string;
      drugs?: string[];
      appliesTo?: string[];
      drug?: string;
      counterpart?: string;
      condition?: string;
      summary: string;
      professionalDetail?: string;
      mechanismClass?: string[];
      referencesCount?: number;
      url?: string;
    }>;
    drug_food: Array<{
      type: string;
      severity: string;
      drugs?: string[];
      appliesTo?: string[];
      drug?: string;
      counterpart?: string;
      condition?: string;
      summary: string;
      professionalDetail?: string;
      mechanismClass?: string[];
      referencesCount?: number;
      url?: string;
    }>;
    drug_condition: Array<{
      type: string;
      severity: string;
      drugs?: string[];
      appliesTo?: string[];
      drug?: string;
      counterpart?: string;
      condition?: string;
      summary: string;
      professionalDetail?: string;
      mechanismClass?: string[];
      referencesCount?: number;
      url?: string;
    }>;
    therapeutic_duplication: Array<{
      type: string;
      severity: string;
      drugs?: string[];
      appliesTo?: string[];
      drug?: string;
      counterpart?: string;
      condition?: string;
      summary: string;
      professionalDetail?: string;
      mechanismClass?: string[];
      referencesCount?: number;
      url?: string;
    }>;
  };
  summary: {
    drug_drug_count: number;
    drug_food_count: number;
    drug_condition_count: number;
    therapeutic_duplication_count: number;
    by_severity: Record<string, number>;
    has_major_interactions: boolean;
    recommend_consult_prescriber: boolean;
  };
  disclaimer: string;
}

export const drugInteractionsApi = {
  check: (drugs: string[]) =>
    api.post<InteractionReport>('/drug-interactions/check', { drugs }),
};

export const handoversApi = {
  create: (payload: {
    templateId: string;
    values: HandoverFormValues;
    patientId: string;
    patientName: string;
    nurseName: string;
    nurseId: string;
    shiftDate: string;
    shiftType: string;
    facilityName: string;
    facilityType: string;
  }) => api.post<{ id: string; message: string; templateId: string; status: string }>('/handovers', payload),
  get: (id: string) => api.get<HandoverDetail>(`/handovers/${id}`),
  search: (params: Record<string, string>) => {
    const q = new URLSearchParams(params).toString();
    return api.get<HandoverSummary[]>(`/handovers?${q}`);
  },
  delete: (id: string) => api.del<{ message: string }>(`/handovers/${id}`),
  transcribe: (payload: {
    templateId: string;
    audioBase64: string;
    mimeType: string;
  }) => api.post<TranscribeResponse>('/handovers/transcribe', payload),
};
