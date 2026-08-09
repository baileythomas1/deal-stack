import type { ReactNode } from "react";

const INPUT_CLASSES =
  "w-full rounded-md border border-navy-200 bg-white px-3 py-2 font-tabular text-sm text-navy-950 focus:border-gold-700 focus:outline-2 focus:outline-offset-2 focus:outline-gold-700";

function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="text-xs font-medium text-navy-700">{children}</span>;
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  step,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          step={step ?? 1}
          onChange={(e) => onChange(e.target.valueAsNumber || 0)}
          className={INPUT_CLASSES}
        />
        {suffix && <span className="whitespace-nowrap text-xs text-navy-500">{suffix}</span>}
      </div>
    </label>
  );
}

/** A field whose stored value is a fraction (0-1) but is edited as a whole percentage. */
export function PercentField({
  label,
  valueFraction,
  onChangeFraction,
  min = 0,
  max,
  step = 0.01,
}: {
  label: string;
  valueFraction: number;
  onChangeFraction: (fraction: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  const displayValue = Number.isFinite(valueFraction) ? +(valueFraction * 100).toFixed(4) : 0;
  return (
    <label className="flex flex-col gap-1">
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={displayValue}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChangeFraction((e.target.valueAsNumber || 0) / 100)}
          className={INPUT_CLASSES}
        />
        <span className="text-xs text-navy-500">%</span>
      </div>
    </label>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <label className="flex flex-col gap-1">
      <FieldLabel>{label}</FieldLabel>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={INPUT_CLASSES}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-navy-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-navy-200 accent-gold-500"
      />
      {label}
    </label>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <FieldLabel>{label}</FieldLabel>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASSES}
      />
    </label>
  );
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h3 className="font-display text-lg font-semibold text-navy-950">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}
