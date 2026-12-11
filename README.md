# Loan Analyzer

Educational web app that shows how much a loan really costs over its whole life (installment, total
interest, monthly expenses such as life insurance, effective annual cost) and how extra payments change
interest and term. Colombian Spanish UI,
amounts in COP. All calculations run in the browser; no financial data is sent to a server.

Specs: [`docs/specs/especificaciones.md`](docs/specs/especificaciones.md) and
[`docs/specs/requerimientos.md`](docs/specs/requerimientos.md).

## Stack

Next.js (App Router) · TypeScript (strict) · Tailwind CSS · decimal.js · Zod · next-intl · Recharts ·
Vitest · Playwright.

## Scripts

| Command             | Purpose                                       |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start the dev server on http://localhost:3000 |
| `npm run build`     | Production build                              |
| `npm run lint`      | ESLint                                        |
| `npm run typecheck` | TypeScript type check                         |
| `npm test`          | Unit tests (Vitest)                           |
| `npm run test:ui`   | Vitest UI in the browser                      |
| `npm run test:e2e`  | End-to-end tests (Playwright)                 |
| `npm run format`    | Format with Prettier                          |

## Structure

- `lib/finance` — pure calculation engine (no UI, no network), reusable by other apps.
- `lib/charts`, `lib/export`, `lib/share`, `lib/format`, `lib/validation` — chart series, CSV/Excel
  files, shareable links, formatting and the Zod schema shared by the form and the engine.
- `components` — UI components; `hooks` — React hooks that connect them to the engine.
- `app` — Next.js pages and layout.
- `messages` — user-facing texts (`es-CO.json`); no UI copy lives in code.
- `e2e` — Playwright tests (flows, accessibility with axe, performance).

## Privacy

Everything runs in the browser. A shared scenario lives in the URL fragment (`#v=1&…`), which browsers
never send to a server; CSV and Excel files are generated locally.

## End-to-end tests

`npm run test:e2e` builds the app and serves it on port 3200, then runs the specs in Chromium, Firefox,
WebKit and a 360 px viewport. WebKit needs system libraries on Linux:
`sudo npx playwright install-deps webkit`. To skip it, pass
`--project=chromium --project=firefox --project=mobile-360`.

## Requirement coverage

Each test name starts with the requirement it covers (`REQ-0xx`), so `npx vitest run -t "REQ-019"`
runs the tests for one requirement.

| Requirement                                                        | Tests                                                                                                    |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| REQ-001–002 Inflation setting                                      | `components/config`, `lib/validation`                                                                    |
| REQ-003 Usury alert                                                | `lib/finance/analyze`, `components/results/RateEquivalences`, `components/config`                        |
| REQ-004 Money format                                               | `lib/format`, `components/form/LoanForm`                                                                 |
| REQ-005–008 Loan fields and rate equivalences                      | `components/form/LoanForm`, `lib/finance/rates`, `lib/validation`, `components/results/RateEquivalences` |
| REQ-009–012 Amortization system, monthly expenses, upfront costs   | `lib/finance/schedule`, `components/form/AdvancedOptions`, `components/form/MonthlyExpensesEditor`       |
| REQ-013–014 Loan in progress (engine only)                         | `lib/finance/currentLoan`                                                                                |
| REQ-015–017 Extra payments                                         | `lib/finance/extraPayments`, `components/extraPayments`                                                  |
| REQ-018–021 Figures, savings, effective annual cost, today's pesos | `lib/finance`, `components/results`, `e2e/simulator`                                                     |
| REQ-022–026 Charts and explanations                                | `lib/charts`, `components/charts`                                                                        |
| REQ-027 Table and CSV/Excel export                                 | `lib/export`, `components/table`, `e2e/simulator`                                                        |
| REQ-028 Shareable link                                             | `lib/share`, `components/share`, `e2e/simulator`                                                         |
| REQ-029 Results after a typing pause                               | `components/simulator/ResultsUpdate`, `components/form/LoanForm`                                         |
| REQ-030 Validation messages                                        | `lib/validation`, `components/form`, `components/extraPayments`                                          |
| REQ-031 Usable from 360 px                                         | `e2e/a11y` (360 px project)                                                                              |
| REQ-032 Decimal arithmetic, acceptance cases within $1             | `lib/finance/schedule`, `lib/finance/extraPayments`                                                      |
| REQ-033 No data sent to a server                                   | `e2e/simulator`, `lib/finance/architecture`                                                              |
| REQ-034 Results in under 200 ms at 360 installments                | `lib/finance/analyze`, `e2e/performance`                                                                 |
| REQ-035 WCAG 2.1 AA                                                | `e2e/a11y`, `components/charts`, `components/results/Figure`                                             |
| REQ-036 Texts only in `messages/`                                  | review: `grep -rnP "[áéíóúñ¿¡]" app components lib hooks` finds only comments                            |
| REQ-037 Currency as a parameter                                    | `lib/format`                                                                                             |
| REQ-038 Engine independent from the UI                             | `lib/finance/architecture`                                                                               |
| REQ-039 Educational notice                                         | `e2e/simulator`                                                                                          |
| REQ-040–041 Stack and browsers                                     | `package.json`, Playwright projects                                                                      |
