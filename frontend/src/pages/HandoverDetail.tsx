import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { handoversApi, templatesApi, HandoverDetail } from '../services/api';
import { FormTemplateSchema } from '../types/form';

export default function HandoverView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [handover, setHandover] = useState<HandoverDetail | null>(null);
  const [template, setTemplate] = useState<FormTemplateSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    handoversApi
      .get(id)
      .then(async data => {
        setHandover(data);
        try {
          const templateData = await templatesApi.get(data.templateId);
          setTemplate(templateData);
        } catch {
          // template might be built-in, ignore load errors
        }
        setError(null);
      })
      .catch(e => {
        setError(e.message || 'Failed to load handover');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="container mx-auto max-w-4xl py-8 px-4">Loading…</div>;
  if (error)
    return (
      <div className="container mx-auto max-w-4xl py-8 px-4">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => navigate('/handovers')}
          className="mt-2 rounded-md bg-primary px-4 py-2 text-white hover:bg-primary-hover"
        >
          Back to List
        </button>
      </div>
    );
  if (!handover || !template) return null;

  function formatFieldValue(value: unknown, fieldType: string): string {
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.join(', ');
    if (fieldType === 'date' && typeof value === 'string') return new Date(value).toLocaleDateString();
    return String(value);
  }

  function printView() {
    window.print();
  }

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4 print:p-0 print:shadow-none">
      <div className="mb-6 flex flex-col gap-4 rounded-lg bg-white p-4 sm:p-6 shadow-sm print:shadow-none">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold text-primary">{template.name}</h1>
          <p className="text-sm text-gray-600">
            Patient: {handover.meta.patientName} ({handover.meta.patientId})
            {' · '} Shift: {handover.meta.shiftType} · Date: {handover.meta.shiftDate}
            {' · '} Nurse: {handover.meta.nurseName}
          </p>
          <p className="text-xs text-gray-400">
            Status: <span className="font-medium">{handover.resource?.status || 'final'}</span>
            {' · '} FHIR ID: {handover.id}
          </p>
        </div>
        <div className="flex flex-row gap-3">
          <Link
            to="/handovers"
            className="rounded-md bg-gray-100 px-4 py-2 text-sm text-gray-700 hover:bg-gray-200"
          >
            Back
          </Link>
          <button
            onClick={printView}
            className="rounded-md bg-primary px-4 py-2 text-sm text-white hover:bg-primary-hover"
          >
            🖨 Print
          </button>
        </div>
      </div>

      {handover.interactions && handover.interactions.length > 0 && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 sm:p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-yellow-800">
            <span>⚠️</span> Medication Interaction Warnings
          </h2>
          <div className="space-y-4">
            {handover.interactions.map((interaction, idx) => (
              <div key={idx} className="rounded-md border border-yellow-200 bg-white p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    interaction.severity === 'severe' ? 'bg-red-100 text-red-800' :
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

      <div className="space-y-6">
        {template.sections.map(section => {
          const hasData = section.fields.some(f => {
            const v = handover.values[f.id];
            return v !== null && v !== undefined && v !== '';
          });
          if (!hasData) return null;

          return (
            <div key={section.id} className="rounded-lg border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-800">
                <span>{section.icon}</span> {section.title}
              </h2>
              <div className="space-y-3">
                {section.fields.map(field => {
                  const value = handover.values[field.id];
                  if (value === null || value === undefined || value === '') return null;
                  return (
                    <div key={field.id} className="grid grid-cols-1 gap-1 md:grid-cols-[160px_1fr] md:gap-4">
                      <dt className="font-medium text-gray-700">{field.label}:</dt>
                      <dd className="text-gray-800 whitespace-pre-wrap">
                        {formatFieldValue(value, field.type)}
                      </dd>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* FHIR Resource view (collapsible) */}
      <details className="mt-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-medium text-gray-700">
          FHIR Composition Resource (raw)
        </summary>
        <pre className="mt-2 overflow-auto text-xs text-gray-800">
          {JSON.stringify(handover.resource, null, 2)}
        </pre>
      </details>
    </div>
  );
}
