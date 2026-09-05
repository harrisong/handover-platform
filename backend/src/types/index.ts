export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'date'
  | 'datetime'
  | 'time'
  | 'rating'
  | 'signature';

export interface FieldOption {
  label: string;
  value: string;
  color?: string;
}

export interface FieldCondition {
  fieldId: string;
  operator: 'eq' | 'neq' | 'contains' | 'gte' | 'lte' | 'in';
  value: unknown;
}

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  description?: string;
  options?: FieldOption[];
  defaultValue?: unknown;
  min?: number;
  max?: number;
  step?: number;
  rows?: number;
  columns?: number;
  conditional?: {
    showWhen: FieldCondition;
  };
  sectionBreak?: boolean;
}

export interface FormSection {
  id: string;
  title: string;
  description?: string;
  icon?: string;
  fields: FormField[];
  collapsible?: boolean;
  defaultOpen?: boolean;
}

export interface FormTemplateSchema {
  id: string;
  name: string;
  description: string;
  facilityType: string;
  version: string;
  fhir?: {
    compositionType?: string;
    compositionTypeName?: string;
    categories?: string[];
  };
  sections: FormSection[];
}

export interface Facility {
  id: number;
  name: string;
  type: string;
  address?: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface Template {
  id: number;
  name: string;
  facility_type: string;
  description?: string;
  schema_json: string;
  is_default: number;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface Nurse {
  id: number;
  facility_id: number;
  name: string;
  email?: string;
  role: string;
  created_at: string;
}

export interface Handover {
  id: number;
  facility_id: number;
  template_id: number;
  patient_id: string;
  nurse_id?: number;
  shift_date: string;
  shift_type: string;
  shift_time?: string;
  data_json: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface HandoverWithDetails extends Handover {
  nurse?: Nurse;
  template?: Template;
  facility?: Facility;
}
