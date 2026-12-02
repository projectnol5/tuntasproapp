# Project memory

## Product intent & audience

- Astra Daihatsu corporate application; primary feature so far is a report ("laporan") page.
- Audience: internal/corporate users (Astra Daihatsu context — automotive dealer group in Indonesia).

## Brand personality & voice

- Corporate, professional tone; Indonesian language used for UI copy and communication.

## Visual design & UX direction

- Splash screen with corporate branding: logo preload, text fallback, startup progress bar, light animations.
- Splash UX details: skip button appears after 1s; shown once per browser session; safe-area inset support; respects `prefers-reduced-motion`.
- Global design instructions live in `.bolt/prompt` (Tailwind + shadcn/ui + Lucide React + JSX).

## Decisions, constraints & rationale

- Stack: Vite + `@vitejs/plugin-react`; TypeScript config (`vite.config.ts`).
- Build runtime: WebContainer, Node 18; `@rolldown/binding-wasm32-wasi` experimental WASI warnings expected.
- Known failure mode: deps listed in `package.json` may be missing from `node_modules` → `[UNRESOLVED_IMPORT]` / `ERR_MODULE_NOT_FOUND`. Fix: run `npm install` before build/deploy.
- Splash screen implemented as separate component + CSS file pair (not styled solely via Tailwind).
- Files added: `src/components/SplashScreen.tsx`, `src/components/SplashScreen.css`.
- Files modified: `src/App.tsx`, `index.html`.
- Splash integrated before report page; build verified successfully.

## Open questions & assumptions

- No separate login or dashboard page exists yet; after splash, users land directly on the report page.
- Broader product scope beyond the report page not yet defined.