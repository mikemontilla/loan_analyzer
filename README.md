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
- `components` — UI components.
- `app` — Next.js pages and layout.
- `messages` — user-facing texts (`es-CO.json`); no UI copy lives in code.
