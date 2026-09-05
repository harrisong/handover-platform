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

export type HandoverStatus = 'draft' | 'final' | 'signed';
export type ShiftType = 'day' | 'night' | 'evening';

export interface NurseInfo {
  uid: string;
  name: string;
  email?: string;
  facilityId: string;
}
