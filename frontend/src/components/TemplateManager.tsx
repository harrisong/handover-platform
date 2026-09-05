import { useState, useEffect } from 'react';
import { api } from '../services/api';
import TemplateEditor from './TemplateEditor';

export interface TemplateSchemaSave {
  id?: string;
  name: string;
  description: string;
  facilityType: string;
  version: string;
  fhir?: { compositionType?: string; compositionTypeName?: string };
  sections: Array<{
    id: string;
    title: string;
    description?: string;
    icon?: string;
    collapsible?: boolean;
    defaultOpen?: boolean;
    fields: Array<{
      id: string;
      label: string;
      type: string;
      required?: boolean;
      placeholder?: string;
      description?: string;
      options?: { label: string; value: string }[];
      rows?: number;
      min?: number;
      max?: number;
    }>;
  }>;
}

export interface TemplateRecord {
  id: string;
  name: string;
  facilityType: string;
  description: string;
  version: string;
  sections: number;
}

interface Props {
  onTemplateSaved?: () => void;
}

export default function TemplateManager({ onTemplateSaved }: Props) {
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<TemplateSchemaSave | null>(null);
  const [viewingVersions, setViewingVersions] = useState<string | null>(null);
  const [versions, setVersions] = useState<Array<{ version: number; createdAt: string }>>([]);

  useEffect(() => {
    loadTemplates();
  }, []);

  async function loadTemplates() {
    setLoading(true);
    try {
      const data = await api.get<TemplateSchemaSave[]>('/templates');
      const records: TemplateRecord[] = data.map(t => ({
        id: t.id || '',
        name: t.name,
        facilityType: t.facilityType,
        description: t.description,
        version: t.version,
        sections: t.sections.length,
      }));
      setTemplates(records);
    } catch {}
    setLoading(false);
  }

  async function deleteTemplate(id: string) {
    if (!confirm('Delete this template? This cannot be undone.')) return;
    try {
      await api.del(`/templates/${id}`);
      loadTemplates();
      onTemplateSaved?.();
    } catch (e: any) {
      alert(e.message || 'Failed to delete template');
    }
  }

  async function loadVersions(id: string) {
    setViewingVersions(id);
    const data = await api.get<Array<{ version: number; createdAt: string }>>(`/templates/${id}/versions`);
    setVersions(data);
  }

  async function loadVersion(id: string, version: number) {
    const data = await api.get<TemplateSchemaSave>(`/templates/${id}?version=${version}`);
    setEditingTemplate(data);
  }

  if (editingTemplate) {
    return (
      <TemplateEditor
        template={editingTemplate}
        onSave={() => {
          setEditingTemplate(null);
          loadTemplates();
          onTemplateSaved?.();
        }}
        onCancel={() => setEditingTemplate(null)}
      />
    );
  }

  return (
    <div>
       <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
         <h2 className="text-xl font-semibold text-gray-800">Template Manager</h2>
         <button
           onClick={() => setEditingTemplate(makeBlankTemplate())}
           className="w-full rounded-md bg-primary px-4 py-2 text-sm text-white hover:bg-primary-hover sm:w-auto"
         >
           + New Template
         </button>
       </div>

       {loading ? (
        <p className="text-gray-500">Loading templates…</p>
      ) : (
        <div className="space-y-3">
          {templates.map(t => (
            <div key={t.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-primary">{t.name}</h3>
                  <p className="text-sm text-gray-600">{t.description}</p>
                  <p className="text-xs text-gray-400">
                    Type: {t.facilityType} · Version: {t.version} · Sections: {t.sections}
                  </p>
                  {versions.length > 0 && viewingVersions === t.id && (
                    <div className="mt-2 space-y-1">
                      {versions.map(v => (
                        <button
                          key={v.version}
                          onClick={() => loadVersion(t.id, v.version)}
                          className="block text-left text-xs text-blue-600 hover:underline"
                        >
                          v{v.version} — {new Date(v.createdAt).toLocaleDateString()}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-row flex-wrap gap-2">
                  {t.id.startsWith('med-surg') === false && !['med-surg', 'icu', 'ed', 'ltc-snf'].includes(t.id) && (
                    <button
                      onClick={() => loadVersions(t.id)}
                      className="rounded-md px-3 py-1.5 text-xs text-gray-600 hover:text-primary"
                    >
                      📋 Versions
                    </button>
                  )}
                  <button
                    onClick={() => setEditingTemplate(makeEditTemplate(t))}
                    className="rounded-md px-3 py-1.5 text-xs text-gray-600 hover:text-primary"
                  >
                    ✏️ Edit
                  </button>
                  {!['med-surg', 'icu', 'ed', 'ltc-snf'].includes(t.id) && (
                    <button
                      onClick={() => deleteTemplate(t.id)}
                      className="rounded-md px-3 py-1.5 text-xs text-red-600 hover:text-red-800"
                    >
                      🗑 Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function makeBlankTemplate(): TemplateSchemaSave {
  return {
    name: '',
    description: '',
    facilityType: '',
    version: '1.0.0',
    sections: [
      {
        id: 'section-1',
        title: 'Section 1',
        fields: [],
      },
    ],
  };
}

function makeEditTemplate(t: TemplateRecord): TemplateSchemaSave {
  return {
    id: t.id,
    name: t.name,
    description: '',
    facilityType: t.facilityType,
    version: t.version,
    sections: [],
  };
}
