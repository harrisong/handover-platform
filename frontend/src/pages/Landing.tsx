import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { templatesApi } from '../services/api';
import { FormTemplateSchema } from '../types/form';

export default function Landing() {
  const [templates, setTemplates] = useState<FormTemplateSchema[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    templatesApi
      .list()
      .then(t => {
        setTemplates(t);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const facilityTypeInfo = [
    { type: 'hospital', label: 'Medical-Surgical', color: 'bg-blue-100' },
    { type: 'hospital_icu', label: 'Intensive Care Unit', color: 'bg-red-100' },
    { type: 'hospital_ed', label: 'Emergency Department', color: 'bg-amber-100' },
    { type: 'nursing_home', label: 'Long-Term Care / SNF', color: 'bg-green-100' },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-10 px-4">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded bg-gray-300"></div>
          <div className="h-4 w-64 rounded bg-gray-300 sm:w-96"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-bold text-primary sm:text-4xl">Nurse Handover Platform</h1>
        <p className="mt-3 max-w-2xl text-sm text-gray-600 sm:text-base">
          Multi-tenant shift handover system supporting hospitals, ICUs, emergency
          departments, and long-term care facilities. Data stored in Google Cloud
          Healthcare FHIR R4.
        </p>
      </div>

      <h2 className="mb-6 text-xl font-semibold text-gray-800 sm:text-2xl">Choose a Facility Type</h2>
      <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {facilityTypeInfo.map(f => {
          const template = templates.find(t => t.facilityType === f.type);
          return (
            <Link
              key={f.type}
              to={`/new?facilityType=${f.type}`}
              className={`rounded-lg border-2 border-transparent p-6 text-center shadow-md transition-all hover:border-primary sm:hover:-translate-y-1`}
            >
              <div className={`mb-3 rounded-full ${f.color} mx-auto flex h-12 w-12 items-center justify-center text-2xl`}>
                {f.type === 'hospital' && '🏥'}
                {f.type === 'hospital_icu' && '⚕️'}
                {f.type === 'hospital_ed' && '🚑'}
                {f.type === 'nursing_home' && '🏠'}
              </div>
              <h3 className="font-semibold text-gray-800">{template?.name || f.label}</h3>
              <p className="mt-1 text-sm text-gray-500">{template?.description || ''}</p>
            </Link>
          );
        })}
      </div>

      <h2 className="mb-6 text-xl font-semibold text-gray-800 sm:text-2xl">Available Templates</h2>
      <div className="space-y-4">
        {templates.map(t => (
          <div key={t.id} className="rounded-lg border bg-white p-4 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="mb-3 sm:mb-0">
              <h3 className="font-bold text-primary">{t.name}</h3>
              <p className="text-sm text-gray-600">{t.description}</p>
              <p className="text-xs text-gray-400">
                Facility type: {t.facilityType} · Version: {t.version} · Sections: {t.sections.length}
              </p>
            </div>
            <Link
              to={`/new?template=${t.id}`}
              className="inline-block rounded-md bg-primary px-4 py-2 text-center text-sm text-white hover:bg-primary-hover"
            >
              Use This Template
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
