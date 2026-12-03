"use client";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  className?: string;
  labelClassName?: string;
}

export function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  className = "",
  labelClassName = "",
}: SelectFieldProps<T>) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className={`text-sm font-medium text-slate-800 ${labelClassName}`}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          const selected = options.find((option) => option.value === event.target.value);
          if (selected) onChange(selected.value);
        }}
        className="w-full cursor-pointer rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
