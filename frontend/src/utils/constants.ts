export const TELEMETRY = {
  APP_NAME: 'Nurse Handover Platform',
  VERSION: '1.0.0',
} as const;

export const SHIFT_TYPES = [
  { value: 'day', label: 'Day (0700-1900)' },
  { value: 'night', label: 'Night (1900-0700)' },
  { value: 'evening', label: 'Evening (1500-2300)' },
];

export const FACILITY_TYPE_LABELS: Record<string, string> = {
  hospital: 'Hospital (Medical-Surgical)',
  hospital_icu: 'Intensive Care Unit (ICU)',
  hospital_ed: 'Emergency Department (ED)',
  nursing_home: 'Long-Term Care / Skilled Nursing (LTC/SNF)',
};
