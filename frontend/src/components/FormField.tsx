import { FormField } from '../types/form';
import { useRef, useEffect } from 'react';

interface Props {
  field: FormField;
  value: any;
  onChange: (fieldId: string, value: unknown) => void;
  error?: boolean;
}

export default function FormFieldRenderer({ field, value, onChange, error }: Props) {
  const { id, label, type, required, placeholder, options, min, max, step, rows } = field;

  const baseInputClasses =
    'w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm';

  const labelClasses = 'block text-sm font-medium text-gray-700';
  const requiredLabel = required ? `${label} *` : label;

  function renderField() {
    switch (type) {
      case 'textarea':
        return (
          <textarea
            id={id}
            value={value ?? ''}
            onChange={e => onChange(id, e.target.value)}
            placeholder={placeholder}
            rows={rows || 3}
            className={`${baseInputClasses} resize-y`}
          />
        );

      case 'number':
        return (
          <input
            id={id}
            type="number"
            value={value ?? ''}
            onChange={e => onChange(id, e.target.value === '' ? null : parseFloat(e.target.value))}
            placeholder={placeholder}
            min={min}
            max={max}
            step={step ?? 'any'}
            className={baseInputClasses}
          />
        );

      case 'select':
        return (
          <select
            id={id}
            value={value ?? ''}
            onChange={e => onChange(id, e.target.value === '' ? null : e.target.value)}
            className={baseInputClasses}
          >
            <option value="">Select…</option>
            {options?.map(o => (
              <option key={o.value} value={o.value} style={o.color ? { backgroundColor: o.color + '20' } : undefined}>
                {o.label}
              </option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="flex flex-col gap-2">
            {options?.map(o => (
              <label key={o.value} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={id}
                  value={o.value}
                  checked={value === o.value}
                  onChange={() => onChange(id, o.value)}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <span className="text-sm">{o.label}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return Array.isArray(value) ? (
          <div className="flex flex-col gap-2">
            {options?.map(o => (
              <label key={o.value} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={value.includes(o.value)}
                  onChange={e => {
                    const current = value as string[];
                    const next = e.target.checked
                      ? [...current, o.value]
                      : current.filter(v => v !== o.value);
                    onChange(id, next);
                  }}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="text-sm">{o.label}</span>
              </label>
            ))}
          </div>
        ) : (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!value}
              onChange={e => onChange(id, e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <span className="text-sm">{label}</span>
          </label>
        );

      case 'multiselect':
        return (
          <select
            id={id}
            multiple
            value={value as string[] || []}
            onChange={e => {
              const selected = Array.from(e.target.selectedOptions).map(o => o.value);
              onChange(id, selected);
            }}
            className={baseInputClasses}
            size={3}
          />
        );

      case 'date':
        return (
          <input
            id={id}
            type="date"
            value={value ?? ''}
            onChange={e => onChange(id, e.target.value || null)}
            className={baseInputClasses}
          />
        );

      case 'time':
        return (
          <input
            id={id}
            type="time"
            value={value ?? ''}
            onChange={e => onChange(id, e.target.value || null)}
            className={baseInputClasses}
          />
        );

      case 'datetime':
        return (
          <input
            id={id}
            type="datetime-local"
            value={value ?? ''}
            onChange={e => onChange(id, e.target.value || null)}
            className={baseInputClasses}
          />
        );

      case 'rating':
        return (
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type="button"
                onClick={() => onChange(id, star)}
                className="rating-star text-2xl text-gray-300 focus:outline-none focus:text-yellow-400"
                aria-label={`Rate ${star}`}
              >
                {star <= (value as number || 0) ? '★' : '☆'}
              </button>
            ))}
          </div>
        );

      case 'signature':
        return <SignatureCanvas fieldId={id} value={value as string | undefined} onChange={onChange} />;

      default:
        return (
          <input
            id={id}
            type="text"
            value={value ?? ''}
            onChange={e => onChange(id, e.target.value)}
            placeholder={placeholder}
            className={baseInputClasses}
          />
        );
    }
  }

  return (
    <div className="mb-4">
      <label htmlFor={id} className={labelClasses}>
        {requiredLabel}
      </label>
      {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
      <div className="mt-1">{renderField()}</div>
      {error && <p className="mt-1 text-xs text-red-600">This field is required</p>}
    </div>
  );
}

function SignatureCanvas({
  fieldId,
  value,
  onChange,
}: {
  fieldId: string;
  value?: string;
  onChange: (fieldId: string, value: unknown) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = value;
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, [value]);

  function getPos(e: MouseEvent | TouchEvent, rect: DOMRect, scale: number) {
    if ('touches' in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scale,
        y: (e.touches[0].clientY - rect.top) * scale,
      };
    }
    return {
      x: (e.clientX - rect.left) * scale,
      y: (e.clientY - rect.top) * scale,
    };
  }

  function startDraw(e: MouseEvent | TouchEvent) {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const scale = Math.max(scaleX, scaleY);

    isDrawingRef.current = true;
    const pos = getPos(e, rect, scale);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  }

  function draw(e: MouseEvent | TouchEvent) {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const scale = Math.max(scaleX, scaleY);

    const pos = getPos(e, rect, scale);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  }

  function stopDraw() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataURL = canvas.toDataURL('image/png');
    if (dataURL !== 'data:,') {
      onChange(fieldId, dataURL);
    }
  }

  function clearSig() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    onChange(fieldId, '');
  }

  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDraw);
    canvas.addEventListener('mouseleave', stopDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', stopDraw);
  }, []);
  /* eslint-enable react-hooks/exhaustive-deps */

  return (
    <div className="rounded-md border-2 border-dashed border-gray-300 p-4 text-center">
      <canvas
        ref={canvasRef}
        width={400}
        height={100}
        className="w-full cursor-crosshair touch-none"
      />
      <div className="mt-2 flex gap-2 justify-center">
        <button
          type="button"
          onClick={clearSig}
          className="text-xs text-gray-600 hover:text-gray-800"
        >
          Clear
        </button>
      </div>
      <p className="mt-1 text-xs text-gray-500">Tap and sign above</p>
    </div>
  );
}
