# SmartFormer — Visual & UX Design Guide

> **Mandatory Reference**: All UI/UX changes in SmartFormer must follow this guide. Every new component, state, or CSS rule **must support both Day (light) and Night (dark) modes**.

---

## 1. Design Philosophy
- **Smart, Clean, Legible**: Crisp surfaces, generous whitespace, clear visual hierarchy, and zero decorative clutter.
- **Tactile & Responsive**: Every interactive action (card click, button press, tab switch, modal open, toast) provides immediate, subtle motion feedback.
- **Dual-Theme Parity**: Tailwind v4 `.dark` class strategy (`@custom-variant dark (&:where(.dark, .dark *));` in `frontend/src/index.css`). Never ship a light-only or dark-only style.

---

## 2. Color Tokens (Day & Night)

| Role | Day Mode | Night Mode |
|---|---|---|
| **App Canvas** | `#F8FAFC` | `slate-950` (`#020617`) |
| **Card / Surface** | `#FFFFFF` | `slate-900` (`#0F172A`) |
| **Subtle / Inset Surface** | `slate-50` (`#F8FAFC`) | `slate-950` / `slate-800/60` |
| **Hairline Border** | `slate-200` (`#E2E8F0`) | `slate-800` (`#1E293B`) |
| **Primary Text** | `slate-900` (`#0F172A`) | `slate-100` (`#F1F5F9`) |
| **Secondary Text** | `slate-500` (`#64748B`) | `slate-400` (`#94A3B8`) |
| **Primary Accent (Cobalt)** | `blue-600` (`#2563EB`) | `blue-600` / `blue-500` (`#3B82F6`) |
| **Success / Approved** | `emerald-50` bg / `emerald-700` text | `emerald-950/60` bg / `emerald-300` text |
| **Warning / Pending / Draft** | `amber-50` bg / `amber-700` text | `amber-950/60` bg / `amber-300` text |
| **Danger / Rejected / Error** | `rose-50` bg / `rose-700` text | `rose-950/60` bg / `rose-300` text |

---

## 3. Typography
- **Display / Headings Font**: `Space Grotesk` (weights `500`, `600`, `700`) — applied to `h1`, `h2`, `h3`, and `.font-display` brand wordmarks with `-0.02em` tracking to give Smarty and page titles a crisp, geometric personality.
- **Primary UI & Forms Font**: `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`) — used for body copy, form labels, inputs, buttons, and tables for maximum legibility.
- **Technical / Monospace**: `JetBrains Mono` (only for field IDs, regexes, submission IDs, and JSON inspection).
- **Scale**:
  - Page Heading: `text-xl font-semibold tracking-tight` (or `text-2xl font-bold` on Home/About hero)
  - Card / Section Title: `text-base font-semibold`
  - Body / Form Input: `text-sm`
  - Helper / Meta: `text-xs`

---

## 4. Motion & Action Feedback Standards
- **Interactive Cards**: `transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.99]`
- **Buttons**: `transition-all duration-150 active:scale-[0.97] disabled:opacity-50`
- **Focus Rings**: Always visible for keyboard users (`focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40`).
- **Async Feedback**: Disable submit/send controls while in flight and show a clear spinner (`Loader2 animate-spin`).
- **Reduced Motion**: Respect user OS preferences (`motion-reduce:transition-none motion-reduce:transform-none` where applicable).

---

## 5. Brand Identity — Smarty Mascot
- Smarty is represented by `SmartyAvatar` (`frontend/src/components/SmartyAvatar.tsx`) and `frontend/public/favicon.svg` — a friendly geometric cobalt-blue bot face with expressive glowing eyes and an antenna spark.
- Use `SmartyAvatar` in:
  - Browser favicon (`frontend/public/favicon.svg`)
  - Sidebar brand mark & Login/Home hero
  - Smarty chat header & assistant message bubbles
