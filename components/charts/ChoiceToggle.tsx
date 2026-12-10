"use client";

import { useId } from "react";

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
}

interface ChoiceToggleProps<T extends string> {
  label: string;
  options: ToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A segmented control built from native radios, so arrow keys move between the options. */
export function ChoiceToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: ChoiceToggleProps<T>) {
  const labelId = useId();
  const name = useId();
  return (
    <div className="flex items-center gap-2 text-sm text-slate-700">
      <span id={labelId}>{label}</span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="inline-flex rounded-md border border-slate-300 p-0.5"
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="cursor-pointer rounded px-3 py-1 font-medium text-slate-800 has-checked:bg-slate-800 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky-700"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}
