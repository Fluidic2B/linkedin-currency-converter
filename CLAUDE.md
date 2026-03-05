# Currency Converter API

## Overview

This project implements a currency converter API that reads conversion rates from a CSV file. The API is built with TypeScript and designed to run both locally for development and on Cloudflare Workers for production deployment.

## Technologies Used

- **Runtime:** Cloudflare Workers
- **Language:** TypeScript
- **Dev server:** Wrangler 3 (`npm run dev` → http://127.0.0.1:8787)
- **Type checking:** `npm run type-check` (tsc --noEmit)
- **Workers types:** `@cloudflare/workers-types`

## Project Structure

```
src/
  index.ts          # Cloudflare Worker entry point
data/
  currencies.csv    # Exchange rates from US Treasury (CSV with ISO codes)
prd/
  requirements.md   # Product requirements document
wrangler.toml       # Wrangler config (entry: src/index.ts)
tsconfig.json       # TypeScript config (moduleResolution: bundler, no DOM lib)
package.json
.gitignore          # Ignores node_modules/, dist/, .wrangler/
```

## Data Source

- File: `data/currencies.csv`
- Columns: `Record Date`, `Country - Currency Description`, `Exchange Rate`, `Effective Date`, `ISO`
- Origin: https://fiscaldata.treasury.gov/datasets/treasury-reporting-rates-exchange/
- All rates are relative to USD
- ISO column was added manually mapping each country-currency to its ISO 4217 code

## Key Decisions

- `Env` interface defined locally in `src/index.ts` (no bindings yet)
- `tsconfig.json` uses `"types": ["@cloudflare/workers-types"]` with no `"DOM"` lib to avoid type conflicts
- `compatibility_date` in `wrangler.toml` set to `"2026-03-04"` (Wrangler 3 falls back to `2025-07-18` with a warning — upgrade to Wrangler 4 to resolve)

## Development Commands

```bash
npm run dev          # Start local dev server on http://127.0.0.1:8787
npm run type-check   # TypeScript type check (no emit)
```
