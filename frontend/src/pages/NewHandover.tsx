import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { templatesApi, handoversApi } from '../services/api';
import { FormTemplateSchema } from '../types/form';
import DynamicForm from '../components/DynamicForm';
import VoiceRecorder from '../components/VoiceRecorder';
import { SHIFT_TYPES, FACILITY_TYPE_LABELS } from '../utils/constants';
import { useAuth } from '../services/firebase';

export default function NewHandover() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, getIdToken } = useAuth();

  const templateParam = searchParams.get('template');
  const facilityTypeParam = searchParams.get('facilityType');

  const [template, setTemplate] = useState<FormTemplateSchema | null>(null);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [interactionWarnings, setInteractionWarnings] = useState<Array<{drugA: string; drugB: string; severity: string; effect: string; recommendation: string}>>([]);
  const [checkingInteractions, setCheckingInteractions] = useState(false);
  const formRef = useRef<{ validate: () => boolean } | null>(null);

   // Meta fields
  const [patientName, setPatientName] = useState('');
  const [patientId, setPatientId] = useState('');
  const [shiftDate, setShiftDate] = useState(new Date().toISOString().split('T')[0]);
  const [shiftType, setShiftType] = useState('day');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        let t: FormTemplateSchema | null = null;
        if (templateParam) {
          t = await templatesApi.get(templateParam);
        } else if (facilityTypeParam) {
          t = await templatesApi.getByFacilityType(facilityTypeParam);
        } else {
          t = await templatesApi.getByFacilityType('hospital');
        }
        setTemplate(t);
        setSaveSuccess(null);
        setError(null);
      } catch (e: any) {
        setError(e.message || 'Failed to load template');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [templateParam, facilityTypeParam]);

  function handleValuesChange(newValues: Record<string, unknown>) {
    setValues(newValues);
  }

  function handleVoiceTranscription(transcribedValues: Record<string, unknown>, _transcript: string) {
    // If the transcription included patient name / MRN, populate the
    // meta fields (which feed FHIR Composition.subject) and merge the
    // remaining values into the form.
    setValues(prev => {
      const updated: Record<string, unknown> = { ...prev };

      const name = transcribedValues.name;
      if (name && typeof name === 'string' && !patientName) {
        updated.name = name;
        setPatientName(name);
      }
      const mrn = transcribedValues.mrn;
      if (mrn && typeof mrn === 'string' && !patientId) {
        updated.mrn = mrn;
        setPatientId(mrn);
      }

      return { ...updated, ...transcribedValues };
    });
  }

  function validateForm(): boolean {
    if (!patientName || !patientId) {
      setError('Please fill in patient name and ID');
      return false;
    }
    return true;
  }

  async function handleSave() {
    if (!template) return;
    const formValid = formRef.current?.validate();
    if (!validateForm()) {
      if (!formValid) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setSaving(true);
    setError(null);
    setSaveSuccess(null);

    try {
      const result = await handoversApi.create({
        templateId: template.id,
        values,
        patientId,
        patientName,
        nurseName: user?.name || 'Unknown Nurse',
        nurseId: user?.uid || 'unknown',
        shiftDate,
        shiftType,
        facilityName: FACILITY_TYPE_LABELS[facilityTypeParam || template.facilityType] || template.name,
        facilityType: facilityTypeParam || template.facilityType,
      });

      setSaveSuccess(`Saved! Handover ID: ${result.id}`);
      setTimeout(() => navigate(`/handover/${result.id}`), 1500);
    } catch (e: any) {
      setError(e.message || 'Failed to save handover');
    } finally {
      setSaving(false);
    }
  }

  function extractMedications(): string[] {
    if (!template) return [];
    const medFieldIds = new Set([
      'scheduled-meds',
      'prn-meds',
      'new-orders',
      'ed-meds',
      'ltc-meds',
      'vaso-drips',
      'icu-infusion',
    ]);
    const fieldIds = new Set<string>();
    for (const section of template.sections) {
      for (const field of section.fields) {
        if (medFieldIds.has(field.id)) fieldIds.add(field.id);
      }
    }
    const raw: string[] = [];
    for (const [key, value] of Object.entries(values)) {
      if (!fieldIds.has(key)) continue;
      if (typeof value !== 'string') continue;
      raw.push(...value.split(/[\n,;]+/));
    }
    return raw
      .map(s => s.replace(/\([^)]*\)/g, ' ').replace(/\b\d+(\.\d+)?\s*(mg|mcg|g|ml|units?|iu|meq|tab|cap|tabs|caps|puff|puffs|spray|sprays|drop|drops|patch|patches|inj|puff)\b\.?/gi, ' '))
      .map(s => s.replace(/\b\d+(\.\d+)?\b/g, ' '))
      .map(s => s.replace(/\b(po|iv|im|sc|sl|pr|ng|og|neb|inh|topical|q\d+h|qid|bid|tid|hs|prn|ac|pc|am|pm|daily|od|os|ou|left|right|bilateral|with|at|given|held|refused|missed|late|due|not|administered|admin|hr|min|sec|mcg\/kg\/min)\b/gi, ' '))
      .map(s => s.replace(/[^\w\s\-\/]/g, ' '))
      .map(s => s.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
  }

  async function handleCheckInteractions() {
    setCheckingInteractions(true);
    setError(null);
    setInteractionWarnings([]);

    const drugs = Array.from(new Set(extractMedications()));
    if (drugs.length < 2) {
      setError('Add at least two medications (in the form) before checking interactions.');
      setCheckingInteractions(false);
      return;
    }

    try {
       const token = await getIdToken();
       const res = await fetch('/api/drug-interactions/check', {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
           ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
         },
         body: JSON.stringify({ drugs }),
       });

      if (!res.ok) {
        const data = await res.json();
        if (data.fallback === 'local') {
          setError('Drugs.com is currently blocking automated requests. Showing local database results only.');
        } else {
          throw new Error(data.error || 'Failed to check interactions');
        }
        return;
      }

      const report = await res.json();
      const warnings = report.interactions?.drug_drug?.map((i: any) => ({
        drugA: i.drugs?.[0] || 'Unknown',
        drugB: i.drugs?.[1] || 'Unknown',
        severity: i.severity,
        effect: i.summary,
        recommendation: i.professionalDetail || 'Consult prescribing physician.',
      })) || [];
      setInteractionWarnings(warnings);
    } catch (e: any) {
      setError(e.message || 'Failed to check interactions');
    } finally {
      setCheckingInteractions(false);
    }
  }

  if (loading || !template) {
    return (
      <div className="container mx-auto max-w-4xl py-8 px-4">
        {loading && <p className="text-gray-600">Loading template…</p>}
        {error && <p className="text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <div className="mb-6 rounded-lg bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-primary">{template.name}</h1>
        <p className="mt-1 text-sm text-gray-600">{template.description}</p>

        {/* Patient Meta */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Patient Name *</label>
            <input
              type="text"
              value={patientName}
              onChange={e => setPatientName(e.target.value)}
              className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
              placeholder="e.g. Jane Doe"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Patient ID / MRN *</label>
            <input
              type="text"
              value={patientId}
              onChange={e => setPatientId(e.target.value)}
              className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
              placeholder="e.g. MRN123456"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Shift Date</label>
            <input
              type="date"
              value={shiftDate}
              onChange={e => setShiftDate(e.target.value)}
              className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Shift Type</label>
            <select
              value={shiftType}
              onChange={e => setShiftType(e.target.value)}
              className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
            >
              {SHIFT_TYPES.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
      </div>
    </div>

      {/* Voice Recording */}
      <div className="mb-6">
        <VoiceRecorder template={template} onTranscriptionComplete={handleVoiceTranscription} />
      </div>

      {/* Dynamic Form */}
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <DynamicForm
          template={template}
          initialValues={values}
          onValuesChange={handleValuesChange}
        />
      </div>

      {/* Save */}
      <div className="mt-6 rounded-lg bg-white p-6 shadow-sm">
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        {saveSuccess && <p className="mb-3 text-sm text-green-600">{saveSuccess}</p>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={handleCheckInteractions}
            disabled={checkingInteractions}
            className="rounded-md bg-yellow-600 px-6 py-3 text-white hover:bg-yellow-700 disabled:opacity-50"
          >
            {checkingInteractions ? 'Checking…' : '💊 Check Interactions'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full rounded-md bg-primary px-6 py-3 text-white hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
          >
            {saving ? 'Saving…' : '💾 Save Handover'}
          </button>
        </div>
      </div>

      {interactionWarnings.length > 0 && (
        <div className="mt-6 rounded-lg border border-yellow-200 bg-yellow-50 p-4 sm:p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-yellow-800">
            <span>⚠️</span> Medication Interaction Warnings
          </h2>
          <div className="space-y-4">
            {interactionWarnings.map((interaction, idx) => (
              <div key={idx} className="rounded-md border border-yellow-200 bg-white p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    interaction.severity === 'major' ? 'bg-red-100 text-red-800' :
                    interaction.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {interaction.severity.toUpperCase()}
                  </span>
                  <span className="font-medium text-gray-800">
                    {interaction.drugA} + {interaction.drugB}
                  </span>
                </div>
                <p className="text-sm text-gray-700 mb-2">{interaction.effect}</p>
                <p className="text-sm text-gray-600 italic">{interaction.recommendation}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-yellow-700">
            This information is for clinical awareness only. Always verify with a pharmacist or prescribing physician before making medication changes.
          </p>
        </div>
      )}
    </div>
  );
}
