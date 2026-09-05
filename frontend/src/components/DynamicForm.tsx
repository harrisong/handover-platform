import { useState, useEffect, useRef } from 'react';
import { FormTemplateSchema } from '../types/form';
import FormSectionRenderer from './FormSection';

interface Props {
  template: FormTemplateSchema;
  initialValues?: Record<string, unknown>;
  onValuesChange?: (values: Record<string, unknown>) => void;
}

export default function DynamicForm({ template, initialValues = {}, onValuesChange }: Props) {
  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [errors, setErrors] = useState<Set<string>>(new Set());
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  // Initialize expanded sections based on template defaults
  useEffect(() => {
    const defaults = new Set<string>();
    template.sections.forEach(section => {
      if (section.collapsible && section.defaultOpen !== false) {
        defaults.add(section.id);
      }
    });
    setExpandedSections(defaults);
  }, [template]);

  // Initialize values with defaults on mount and when template changes
  useEffect(() => {
    const initial: Record<string, unknown> = {};
    template.sections.forEach(section => {
      section.fields.forEach(field => {
        if (field.id in initialValues) {
          initial[field.id] = initialValues[field.id];
        } else if (field.defaultValue !== undefined) {
          initial[field.id] = field.defaultValue;
        } else {
          initial[field.id] = field.type === 'checkbox' ? false : field.type === 'multiselect' ? [] : '';
        }
      });
    });
    setValues(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template.id]);

  // Sync external value updates (e.g., voice transcription) into the form.
  // Only fills in fields that are still empty, preserving user-entered values.
  useEffect(() => {
    setValues(prev => {
      const updated = { ...prev };
      let changed = false;
      template.sections.forEach(section => {
        section.fields.forEach(field => {
          const newVal = initialValues[field.id];
          if (newVal !== undefined && newVal !== null && newVal !== '') {
            const currentVal = updated[field.id];
            if (currentVal === undefined || currentVal === null || currentVal === '') {
              updated[field.id] = newVal;
              changed = true;
            }
          }
        });
      });
      return changed ? updated : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(initialValues)]);

  function handleChange(fieldId: string, value: unknown) {
    const newValues = { ...values, [fieldId]: value };
    setValues(newValues);
    onValuesChange?.(newValues);
    // Clear error for this field if it was set
    if (errors.has(fieldId)) {
      setErrors(prev => {
        const next = new Set(prev);
        next.delete(fieldId);
        return next;
      });
    }
  }

  function toggleSection(id: string) {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function validate(): boolean {
    const requiredFields = template.sections
      .flatMap(s => s.fields)
      .filter(f => f.required)
      .map(f => f.id);

    const newErrors = new Set<string>();
    for (const fid of requiredFields) {
      const val = values[fid];
      if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
        newErrors.add(fid);
      }
    }
    setErrors(newErrors);
    return newErrors.size === 0;
  }

  // External validation trigger
  const formRef = useRef<{ validate: () => boolean } | null>(null);
  const formDivRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    formRef.current = { validate };
  }, [values]);

  return (
    <div className="space-y-6">
      {template.sections.map(section => (
        <FormSectionRenderer
          key={section.id}
          section={section}
          values={values}
          onChange={handleChange}
          errors={errors}
          expandedSections={expandedSections}
          toggleSection={toggleSection}
        />
      ))}
      <div ref={formDivRef} />
    </div>
  );
}
