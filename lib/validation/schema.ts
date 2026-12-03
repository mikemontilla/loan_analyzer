import { z } from "zod";
import {
  Decimal,
  MAX_TERM_MONTHS,
  MIN_TERM_MONTHS,
  type CurrencyCode,
  type ExtraPayment,
  type LoanInput,
  type MonthlyExpense,
  type SimulationConfig,
  type YearMonth,
} from "@/lib/finance";
import { DEFAULT_CURRENCY } from "@/lib/format/currency";
import { parseLocaleNumber } from "@/lib/format/format";
import type { LoanFormValues, SimulationConfigFormValues } from "./formValues";

const PERCENT_SCALE = 100;

/** Error messages are translation keys (REQ-036), resolved by the UI. */
type Check = (value: Decimal) => string | null;

const nonNegative: Check = (v) => (v.isNegative() ? "errors.mustBeNonNegative" : null);
const positive: Check = (v) => (v.greaterThan(0) ? null : "errors.mustBePositive");
const wholeNumber: Check = (v) => (v.isInteger() ? null : "errors.mustBeInteger");
const between =
  (min: number, max: number, message: string): Check =>
  (v) =>
    v.lessThan(min) || v.greaterThan(max) ? message : null;

type Read =
  { kind: "empty" } | { kind: "error"; message: string } | { kind: "value"; value: Decimal };

function read(text: string, checks: Check[]): Read {
  if (text.trim() === "") return { kind: "empty" };
  const value = parseLocaleNumber(text);
  if (!value) return { kind: "error", message: "errors.invalidNumber" };
  const message = checks.map((check) => check(value)).find((result) => result !== null);
  return message ? { kind: "error", message } : { kind: "value", value };
}

function issue(
  ctx: z.RefinementCtx,
  message: string,
  path: (string | number)[] = [],
): typeof z.NEVER {
  ctx.addIssue({ code: "custom", message, path });
  return z.NEVER;
}

/** Reads a field that may depend on sibling values; reports errors at `path`. */
function readField(
  ctx: z.RefinementCtx,
  path: (string | number)[],
  text: string,
  checks: Check[],
  emptyMessage = "errors.required",
): Decimal | null {
  const result = read(text, checks);
  if (result.kind === "value") return result.value;
  ctx.addIssue({
    code: "custom",
    message: result.kind === "error" ? result.message : emptyMessage,
    path,
  });
  return null;
}

const requiredDecimal = (...checks: Check[]) =>
  z.string().transform((text, ctx) => {
    const result = read(text, checks);
    if (result.kind === "value") return result.value;
    return issue(ctx, result.kind === "error" ? result.message : "errors.required");
  });

const decimalOrZero = (...checks: Check[]) =>
  z.string().transform((text, ctx) => {
    const result = read(text, checks);
    if (result.kind === "error") return issue(ctx, result.message);
    return result.kind === "value" ? result.value : new Decimal(0);
  });

const optionalDecimal = (...checks: Check[]) =>
  z.string().transform((text, ctx): Decimal | undefined => {
    const result = read(text, checks);
    if (result.kind === "error") return issue(ctx, result.message);
    return result.kind === "value" ? result.value : undefined;
  });

const percent = (value: Decimal) => value.div(PERCENT_SCALE);

const extraPaymentSchema = z.object({
  id: z.string(),
  amount: optionalDecimal(positive),
  frequency: z.enum(["once", "monthly", "annual"]),
  startPeriod: requiredDecimal(wholeNumber, nonNegative),
  endPeriod: z.string(),
  mode: z.enum(["reduceTerm", "reduceInstallment"]),
});

const monthlyExpenseSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    kind: z.enum(["balanceRate", "principalRate", "fixedAmount"]),
    value: decimalOrZero(nonNegative),
  })
  .transform(({ id, kind, value }): MonthlyExpense => ({
    id,
    kind,
    // REQ-010: rate kinds are typed as a monthly percentage
    value: kind === "fixedAmount" ? value : percent(value),
  }));

const loanFieldsSchema = z.object({
  principal: requiredDecimal(positive, wholeNumber),
  rate: requiredDecimal(nonNegative),
  rateType: z.enum(["effectiveAnnual", "monthly", "nominalAnnualMonthly"]),
  termMonths: requiredDecimal(
    wholeNumber,
    between(MIN_TERM_MONTHS, MAX_TERM_MONTHS, "errors.termRange"),
  ),
  system: z.enum(["fixedInstallment", "constantPrincipal"]),
  monthlyExpenses: z.array(monthlyExpenseSchema),
  upfrontCosts: decimalOrZero(nonNegative),
  extraPayments: z.array(extraPaymentSchema),
});

type LoanFields = z.output<typeof loanFieldsSchema>;
type ExtraPaymentFields = LoanFields["extraPayments"][number];

function readExtraPayment(
  payment: ExtraPaymentFields,
  index: number,
  termMonths: number,
  ctx: z.RefinementCtx,
): ExtraPayment | null | undefined {
  const { id, amount, frequency, mode } = payment;
  // A payment still being filled in (no amount yet) is left out rather than blocking the results
  if (amount === undefined) return undefined;
  const path = (field: string) => ["extraPayments", index, field];
  const startPeriod = payment.startPeriod.toNumber();
  // Installment 0 means right after disbursement, before the first installment
  if (startPeriod > termMonths) {
    issue(ctx, "errors.extraStartRange", path("startPeriod"));
    return null;
  }
  if (frequency === "once" || payment.endPeriod.trim() === "") {
    return { id, amount, frequency, startPeriod, mode };
  }
  const end = readField(ctx, path("endPeriod"), payment.endPeriod, [wholeNumber]);
  if (end === null) return null;
  if (end.lessThan(startPeriod)) return issue(ctx, "errors.extraEndBeforeStart", path("endPeriod"));
  if (end.greaterThan(termMonths)) return issue(ctx, "errors.extraEndAfterTerm", path("endPeriod"));
  return { id, amount, frequency, startPeriod, endPeriod: end.toNumber(), mode };
}

/** Shared by the form and the engine (spec: one schema for both). Output is the engine input. */
export const loanFormSchema = loanFieldsSchema.transform((form, ctx) => {
  const termMonths = form.termMonths.toNumber();
  const extraPayments = form.extraPayments.map((payment, index) =>
    readExtraPayment(payment, index, termMonths, ctx),
  );
  if (extraPayments.some((payment) => payment === null)) return z.NEVER;
  const completePayments = extraPayments.filter(
    (payment): payment is ExtraPayment => payment !== undefined && payment !== null,
  );

  return {
    principal: form.principal,
    rate: { value: percent(form.rate), type: form.rateType },
    termMonths,
    system: form.system,
    monthlyExpenses: form.monthlyExpenses,
    upfrontCosts: form.upfrontCosts,
    extraPayments: completePayments,
  };
});

export const simulationConfigSchema = z
  .object({
    inflationEnabled: z.boolean(),
    expectedInflation: z.string(),
    usuryRate: optionalDecimal(positive),
  })
  .transform((form, ctx) => {
    if (!form.inflationEnabled) {
      return { inflationEnabled: false, usuryRate: form.usuryRate && percent(form.usuryRate) };
    }
    // REQ-002: inflation enabled without a value blocks the simulation
    const inflation = readField(
      ctx,
      ["expectedInflation"],
      form.expectedInflation,
      [nonNegative],
      "errors.inflationRequired",
    );
    if (inflation === null) return z.NEVER;
    return {
      inflationEnabled: true,
      expectedInflation: percent(inflation),
      usuryRate: form.usuryRate && percent(form.usuryRate),
    };
  });

export type FieldErrors = Record<string, string>;
export type ValidationResult<T> =
  { success: true; data: T } | { success: false; errors: FieldErrors };

function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const { path, message } of error.issues) {
    const key = path.join(".");
    errors[key] ??= message;
  }
  return errors;
}

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

export function validateLoanForm(
  values: LoanFormValues,
  firstPaymentMonth: YearMonth,
): ValidationResult<LoanInput> {
  const result = loanFormSchema.safeParse(values);
  if (!result.success) return { success: false, errors: toFieldErrors(result.error) };
  return { success: true, data: { ...result.data, firstPaymentMonth } };
}

export function validateSimulationConfig(
  values: SimulationConfigFormValues,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): ValidationResult<SimulationConfig> {
  const result = simulationConfigSchema.safeParse(values);
  if (!result.success) return { success: false, errors: toFieldErrors(result.error) };
  return { success: true, data: withoutUndefined({ currency, ...result.data }) };
}
