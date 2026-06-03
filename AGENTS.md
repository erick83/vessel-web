# AGENTS.md — Vessel CRM

## Project Identity

**Vessel CRM** is a WhatsApp-based multi-agent CRM for retail businesses. This repository (`vessel-web`) contains the **frontend prototype** built with Svelte 5 + Vite 8. The full product vision (Go backend, PostgreSQL, Redis, WebSockets, WhatsApp API, payment gateways, ERP sync daemon) is documented in `Vessel.md`.

## Tech Stack (Current)

| Layer | Technology |
|-------|-----------|
| UI Framework | Svelte 5 (runes API) |
| Build Tool | Vite 8 |
| Language | Plain JavaScript (ESM, no TypeScript) |
| Styling | Global CSS with CSS custom properties (`src/app.css`) |
| Icons | Material Symbols Outlined (font) |
| Fonts | Inter, JetBrains Mono |
| Package Manager | npm |

**No router, no HTTP client, no state library.** Everything is hand-rolled with Svelte 5 runes.

## Scripts

Use **pnpm** instead of npm. Othewise, use npm.

```bash
pnpm run dev       # Start dev server (HMR)
pnpm run build     # Production build → dist/
pnpm run preview   # Preview production build
```

### ✅ PNPM - ✅ Svelte 5 - ✅ TypeScript - ✅ Componentes UI Modulares - ✅ Sistema de Temas

## Project Structure

```
src/
├── main.js               # Entry point — mounts App.svelte, imports app.css
├── app.css                # Global design system (CSS custom properties, utilities)
├── App.svelte             # Root layout: sidebar + top bar + view router
└── lib/
    ├── Sidebar.svelte     # Navigation sidebar (5 menu items + footer)
    ├── InboxView.svelte   # Core: chat threads + message view + cart/payment flow
    ├── OrdersView.svelte  # Order management table + detail drawer
    ├── CatalogView.svelte # Product catalog with stats and slide-over detail panel
    ├── AnalyticsView.svelte # Sales dashboard: KPIs, charts, leaderboard
    ├── SettingsView.svelte # ERP sync settings and health monitoring
    └── Counter.svelte     # Boilerplate from template (unused)
```

## Architecture Patterns

### Navigation: Manual View Switching (No Router)

Views are switched by binding `currentView` (a `$state` string) between `App.svelte` and `Sidebar.svelte` using Svelte 5 `$bindable()`:

```svelte
<!-- App.svelte -->
<Sidebar bind:currentView={currentView} />
{#if currentView === 'inbox'}
  <InboxView />
{:else if currentView === 'catalog'}
  <CatalogView />
...
{/if}
```

Available views: `'inbox'`, `'catalog'`, `'analytics'`, `'orders'`, `'settings'`.

When adding a new view:
1. Create the component in `src/lib/`
2. Import it in `App.svelte`
3. Add an `{#else if}` block in the view router
4. Add a menu item in `Sidebar.svelte`'s `menuItems` array

### Svelte 5 Runes (Mandatory)

This project uses **exclusively** the Svelte 5 runes API. Never use the legacy Svelte 4 API.

| Rune | Usage |
|------|-------|
| `let x = $state(value)` | Reactive local state |
| `let y = $derived(expression)` | Computed/derived values |
| `let { prop } = $props()` | Component props (destructured) |
| `let { prop = $bindable() } = $props()` | Two-way bindable prop |

Event handlers use `onclick={handler}` syntax (not `on:click`), `bind:value` for inputs, etc.

### Data: All Mock/In-Memory

**Every view contains inline hardcoded mock data.** There is zero backend integration. All data (`catalogProducts[]`, `threads[]`, `messages[]`, `orders[]`, etc.) lives inside component `<script>` blocks. Product images use Google CDN placeholder URLs.

When implementing real data fetching, replace inline mock arrays with `$state`-wrapped API responses.

## Design System

All design tokens are in `src/app.css` as CSS custom properties. Key conventions:

### Colors (semantic tokens)
- `--surface-*` — Background surfaces
- `--on-surface`, `--on-surface-variant` — Text colors
- `--primary`, `--primary-container` — Primary actions
- `--secondary` — Vibrant blue `#0051d5`
- `--status-success`, `--status-warning`, `--status-error` — Status indicators
- `--vessel-navy` — Brand navy `#1E293B`
- `--border-subtle` — Borders

### Typography
- Body: `Inter` (sans-serif)
- Data/numbers: `JetBrains Mono` (`.font-data-mono`)
- Icons: `Material Symbols Outlined` (`.material-symbols-outlined`)

### Utility Classes (prefer these)
- `.text-[size]` — Text size utility
- `.w-full` — Full width
- `.flex-align-center` — Flex row, centered
- `.gap-*` — Flex gap (in pixels)
- `.custom-scrollbar` — Styled scrollbars

Component-scoped `<style>` blocks use the same CSS custom properties.

## Component Conventions

- One component per file in `src/lib/`
- `<script>` at top, template in middle, `<style>` at bottom
- Styles are scoped by default (Svelte compilation)
- Icons via `<span class="material-symbols-outlined">icon_name</span>`
- Layouts use flexbox and CSS Grid
- Components are self-contained with their own mock data

## What NOT to Do

- **Do not add a routing library** without explicit instruction — the manual view-switch pattern is intentional for the prototype phase
- **Do not introduce TypeScript** without updating `jsconfig.json` and the team's agreement
- **Do not add state management libraries** — Svelte 5 runes handle all current needs
- **Do not add CSS frameworks** (Tailwind, Bootstrap) — the custom design system in `app.css` is the single source of truth
- **Do not connect to a real backend** until the Go backend is implemented and API contracts are established
- **Do not add `console.log`** in production-bound code — use proper logging patterns once the backend exists

## Future: Full-Stack Vision

Per `Vessel.md`, the planned architecture includes:
- **Go backend** handling Meta WhatsApp Cloud API webhooks, WebSockets, payment gateway integration (PagoMovil C2P, Binance Pay)
- **PostgreSQL** for multi-tenant data (accounts, orders, audit trails)
- **Redis** for chat session state, product catalog cache, message queues
- **Windows Connector daemon** (Go/C#) syncing local ERP (Saint/Profit) inventory to the cloud

When the backend is ready, the frontend will transition from mock data to API-driven state. The component structure and view-switching pattern are designed to accommodate this transition with minimal refactoring.
