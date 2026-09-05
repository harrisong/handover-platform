import { useState } from 'react';
import { api } from '../services/api';
import { TemplateSchemaSave } from './TemplateManager';

interface Props {
  template: TemplateSchemaSave;
  onSave: () => void;
  onCancel: () => void;
}

const FIELD_TYPES = [
  'text', 'textarea', 'number', 'select', 'multiselect',
  'checkbox', 'radio', 'date', 'datetime', 'time', 'rating', 'signature',
];

const FACILITY_TYPES = [
  { value: 'hospital', label: 'Hospital (Med-Surg)' },
  { value: 'hospital_icu', label: 'Hospital ICU' },
  { value: 'hospital_ed', label: 'Hospital ED' },
  { value: 'nursing_home', label: 'Nursing Home / LTC-SNF' },
  { value: 'clinic', label: 'Outpatient Clinic' },
  { value: 'other', label: 'Other' },
];

export default function TemplateEditor({ template, onSave, onCancel }: Props) {
  const [form, setForm] = useState<TemplateSchemaSave>(template);

  function updateSection(idx: number, field: keyof typeof form.sections[number], value: any) {
    const sections = [...form.sections];
    (sections[idx] as any)[field] = value;
    // Recompute section id from title if blank
    if (field === 'title' && !sections[idx].id) {
      sections[idx].id = value.toLowerCase().replace(/\s+/g, '-');
    }
    setForm({ ...form, sections });
  }

  function updateField(sectionIdx: number, fieldIdx: number, field: string, value: any) {
    const sections = [...form.sections];
    (sections[sectionIdx].fields[fieldIdx] as any)[field] = value;
    setForm({ ...form, sections });
  }

  function addSection() {
    setForm({
      ...form,
      sections: [
        ...form.sections,
        {
          id: `section-${form.sections.length + 1}`,
          title: `Section ${form.sections.length + 1}`,
          fields: [],
        },
      ],
    });
  }

  function removeSection(idx: number) {
    if (form.sections.length <= 1) return;
    const sections = form.sections.filter((_, i) => i !== idx);
    setForm({ ...form, sections });
  }

  function addField(sectionIdx: number) {
    const sections = [...form.sections];
    const fieldCount = sections[sectionIdx].fields.length;
    sections[sectionIdx].fields.push({
      id: `field-${Date.now()}`,
      label: '',
      type: 'text',
    });
    setForm({ ...form, sections });
  }

  function removeField(sectionIdx: number, fieldIdx: number) {
    const sections = [...form.sections];
    sections[sectionIdx].fields.splice(fieldIdx, 1);
    setForm({ ...form, sections });
  }

  async function save() {
    if (!form.name || !form.facilityType || form.sections.length === 0) {
      alert('Name, facility type, and at least one section are required');
      return;
    }

    try {
      if (form.id) {
        await api.put(`/templates/${form.id}`, form);
      } else {
        await api.post('/templates', form);
      }
      onSave();
    } catch (e: any) {
      alert(e.message || 'Failed to save template');
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-primary">
        {form.id ? 'Edit Template' : 'Create New Template'}
      </h2>

      {/* Template metadata */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">Template Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
            placeholder="e.g. Pediatric Med-Surg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Facility Type *</label>
          <select
            value={form.facilityType}
            onChange={e => setForm({ ...form, facilityType: e.target.value })}
            className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
          >
            {FACILITY_TYPES.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Description</label>
        <textarea
          value={form.description}
          onChange={e => setForm({ ...form, description: e.target.value })}
          rows={2}
          className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
          placeholder="Brief description of what this template is for"
        />
      </div>

      {/* Sections */}
      {form.sections.map((section, si) => (
        <div key={si} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700">Section Title</label>
              <input
                type="text"
                value={section.title}
                onChange={e => updateSection(si, 'title', e.target.value)}
                className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
              />
            </div>
            <div className="w-16">
              <label className="block text-sm font-medium text-gray-700">Icon</label>
              <input
                type="text"
                value={section.icon || ''}
                onChange={e => updateSection(si, 'icon', e.target.value || undefined)}
                className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                placeholder="😊"
              />
            </div>
            {!['med-surg', 'icu', 'ed', 'ltc-snf'].some(id => section.id.startsWith(id)) && (
              <button
                onClick={() => removeSection(si)}
                className="rounded-md bg-red-100 px-3 py-1 text-sm text-red-700 hover:bg-red-200"
              >
                Remove Section
              </button>
            )}
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700">Section Description</label>
            <input
              type="text"
              value={section.description || ''}
              onChange={e => updateSection(si, 'description', e.target.value || undefined)}
              className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
            />
          </div>
          <label className="mb-2 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!section.collapsible}
              onChange={e => updateSection(si, 'collapsible', e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            Collapsible
          </label>

          {/* Fields */}
          <div className="mt-3 space-y-3">
            {section.fields.map((field, fi) => (
               <div key={fi} className="border-l-2 border-gray-200 pl-3">
                 <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                   <div className="flex-1 sm:min-w-[100px]">
                     <label className="block text-xs font-medium text-gray-600">Field ID</label>
                     <input
                       type="text"
                       value={field.id}
                       onChange={e => updateField(si, fi, 'id', e.target.value)}
                       className="mt-1 w-full rounded-md border-gray-300 shadow-sm text-xs focus:border-primary focus:ring-primary"
                     />
                   </div>
                   <div className="flex-1 sm:min-w-[100px]">
                     <label className="block text-xs font-medium text-gray-600">Label</label>
                     <input
                       type="text"
                       value={field.label}
                       onChange={e => updateField(si, fi, 'label', e.target.value)}
                       className="mt-1 w-full rounded-md border-gray-300 shadow-sm text-xs focus:border-primary focus:ring-primary"
                     />
                   </div>
                   <div className="w-full sm:w-32">
                     <label className="block text-xs font-medium text-gray-600">Type</label>
                     <select
                       value={field.type}
                       onChange={e => updateField(si, fi, 'type', e.target.value)}
                       className="mt-1 w-full rounded-md border-gray-300 shadow-sm text-xs focus:border-primary focus:ring-primary"
                     >
                       {FIELD_TYPES.map(t => (
                         <option key={t} value={t}>{t}</option>
                       ))}
                     </select>
                   </div>
                   <button
                     onClick={() => removeField(si, fi)}
                     className="mt-4 rounded-md bg-gray-100 px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-200 sm:mt-0"
                   >
                     ✕
                   </button>
                 </div>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                   <div>
                     <label className="block text-xs font-medium text-gray-600">Placeholder</label>
                     <input
                       type="text"
                       value={field.placeholder || ''}
                       onChange={e => updateField(si, fi, 'placeholder', e.target.value || undefined)}
                       className="mt-1 w-full rounded-md border-gray-300 shadow-sm text-xs focus:border-primary focus:ring-primary"
                     />
                   </div>
                   <label className="flex items-center gap-2 text-xs">
                     <input
                       type="checkbox"
                       checked={!!field.required}
                       onChange={e => updateField(si, fi, 'required', e.target.checked)}
                       className="h-4 w-4"
                     />
                     Required
                   </label>
                   {['select', 'multiselect', 'radio'].includes(field.type) && (
                     <div>
                       <label className="block text-xs font-medium text-gray-600">Options (label=value)</label>
                       <textarea
                         value={(field.options || []).map(o => `${o.label}=${o.value}`).join('\n')}
                         onChange={e => {
                           const opts = e.target.value.split('\n')
                             .filter(line => line.trim())
                             .map(line => {
                               const [label, value] = line.split('=');
                               return { label: label.trim(), value: (value || label).trim() };
                             });
                           updateField(si, fi, 'options', opts);
                         }}
                         rows={3}
                         className="mt-1 w-full rounded-md border-gray-300 shadow-sm text-xs focus:border-primary focus:ring-primary"
                       />
                     </div>
                   )}
                 </div>
              </div>
            ))}
            <button
              onClick={() => addField(si)}
              className="rounded-md bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-gray-200"
            >
              + Add Field
            </button>
          </div>
        </div>
      ))}

      <button
        onClick={addSection}
        className="rounded-md bg-blue-100 px-4 py-2 text-sm text-blue-700 hover:bg-blue-200"
      >
        + Add Section
      </button>

      {/* Save */}
      <div className="flex flex-col gap-3 border-t border-gray-200 pt-4 sm:flex-row">
        <button
          onClick={save}
          className="rounded-md bg-primary px-5 py-2 text-white hover:bg-primary-hover"
        >
          Save Template
        </button>
        <button
          onClick={onCancel}
          className="rounded-md bg-gray-100 px-5 py-2 text-gray-700 hover:bg-gray-200"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
