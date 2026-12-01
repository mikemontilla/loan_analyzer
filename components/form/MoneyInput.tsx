"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { groupThousandsInput } from "@/lib/format/format";
import { TextField } from "./TextField";

type MoneyInputProps = Omit<ComponentProps<typeof TextField>, "inputMode" | "inputRef">;

const NON_DIGITS = /\D/g;

function wholeDigitsBefore(text: string, caret: number): number {
  return text.slice(0, caret).split(",")[0].replace(NON_DIGITS, "").length;
}

/** Position right after the n-th digit, so the caret stays next to what the user just typed. */
function caretAfterDigits(text: string, digits: number): number {
  if (digits === 0) return 0;
  let seen = 0;
  for (let index = 0; index < text.length; index++) {
    if (/\d/.test(text[index]) && ++seen === digits) return index + 1;
  }
  return text.length;
}

/** Amount in pesos, shown with thousands separators while typing (REQ-004). */
export function MoneyInput({ value, onChange, ...props }: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaretDigits = useRef<number | null>(null);

  useLayoutEffect(() => {
    const input = inputRef.current;
    const digits = pendingCaretDigits.current;
    pendingCaretDigits.current = null;
    if (!input || digits === null || document.activeElement !== input) return;
    const caret = caretAfterDigits(value, digits);
    input.setSelectionRange(caret, caret);
  }, [value]);

  return (
    <TextField
      {...props}
      value={value}
      inputMode="numeric"
      inputRef={inputRef}
      onChange={(text, input) => {
        pendingCaretDigits.current = wholeDigitsBefore(text, input.selectionStart ?? text.length);
        onChange(groupThousandsInput(text), input);
      }}
    />
  );
}
