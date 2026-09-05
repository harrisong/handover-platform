import { FormSection } from '../types/form';
import FormFieldRenderer from './FormField';

interface Props {
  section: FormSection;
  values: Record<string, unknown>;
  onChange: (fieldId: string, value: unknown) => void;
  errors: Set<string>;
  expandedSections: Set<string>;
  toggleSection: (id: string) => void;
}

export default function FormSectionRenderer({
  section,
  values,
  onChange,
  errors,
  expandedSections,
  toggleSection,
}: Props) {
  const isOpen = section.collapsible ? expandedSections.has(section.id) : true;
  const isCollapsible = !!section.collapsible;
  const defaultOpen = section.defaultOpen ?? true;

  // Initialize section as open or closed
  const expanded = !isCollapsible || (isCollapsible && defaultOpen) || isOpen;

  return (
    <div className="mb-6 rounded-lg border border-gray-200 bg-white shadow-sm">
      <div
        className={`flex items-center justify-between p-4 ${
          isCollapsible ? 'cursor-pointer' : ''
        } ${isCollapsible ? 'hover:bg-gray-50' : ''}`}
        onClick={isCollapsible ? () => toggleSection(section.id) : undefined}
      >
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
            <span>{section.icon}</span> {section.title}
          </h2>
          {section.description && (
            <p className="mt-1 text-sm text-gray-500">{section.description}</p>
          )}
        </div>
        {isCollapsible && (
          <svg
            className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </div>

      {expanded && (
        <div className="p-4 pt-0">
          {section.fields.map(field => (
            <FormFieldRenderer
              key={field.id}
              field={field}
              value={values[field.id]}
              onChange={onChange}
              error={errors.has(field.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
