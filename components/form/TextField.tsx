"use client";

import type { Ref } from "react";

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string, input: HTMLInputElement) => void;
  onBlur?: () => void;
  hint?: string;
  /** Already translated error message */
  error?: string;
  inputMode?: "decimal" | "numeric" | "text";
  className?: string;
  /** e.g. "sm:sr-only" when a table header already names the column */
  labelClassName?: string;
  /** Unit shown after the input ("%"); the label must already name it for screen readers */
  suffix?: string;
  inputRef?: Ref<HTMLInputElement>;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  hint,
  error,
  inputMode = "decimal",
  className = "",
  labelClassName = "",
  suffix,
  inputRef,
}: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className={`text-sm font-medium text-slate-800 ${labelClassName}`}>
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          ref={inputRef}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value, event.target)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full rounded-md border bg-white px-3 py-2 text-base text-slate-900 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            error ? "border-red-600" : "border-slate-400"
          }`}
        />
        {suffix && (
          <span aria-hidden="true" className="w-4 shrink-0 text-sm text-slate-700">
            {suffix}
          </span>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-xs text-slate-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
