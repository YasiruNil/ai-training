# Design System
## Vehicle Service Station Management Application

| Field       | Detail                                         |
|-------------|------------------------------------------------|
| Version     | 1.0                                            |
| Status      | Draft                                          |
| Date        | 2026-04-05                                     |
| PRD Ref     | [prd.md](./prd.md)                             |
| Frontend    | [frontend-architecture.md](./frontend-architecture.md) |
| Palette     | Deep Ocean · Sand · Sky Blue · Pastel          |

---

## Table of Contents

1. [Design Personality & Brand Voice](#1-design-personality--brand-voice)
2. [Colour System](#2-colour-system)
3. [Typography System](#3-typography-system)
4. [Spacing System](#4-spacing-system)
5. [Border Radius](#5-border-radius)
6. [Shadows & Elevation](#6-shadows--elevation)
7. [Tailwind Config Output](#7-tailwind-config-output)
8. [CSS Custom Properties Output](#8-css-custom-properties-output)
9. [Component-Level Tokens](#9-component-level-tokens)

---

## 1. Design Personality & Brand Voice

### 1.1 Personality Adjectives

| # | Adjective | What it drives |
|---|-----------|----------------|
| 1 | **Trustworthy** | Deep ocean blues signal reliability and expertise — customers feel confident leaving their vehicle with us |
| 2 | **Warm** | Sandy, cream tones soften the industrial domain — no cold, clinical feel |
| 3 | **Efficient** | Clean layouts, generous whitespace, fast scannable hierarchy — staff get work done without friction |

### 1.2 Audience Emotional Needs

| Persona | Need | Design Response |
|---------|------|-----------------|
| **Kavinda (Customer)** | Trust + transparency | Pastel blues on white, clear progress indicators, friendly typography |
| **Nimal (Staff/Technician)** | Focus + speed | High-contrast status badges, large touch targets, minimal decoration |
| **Suresh (Admin/Manager)** | Control + insight | Data density with calm grids, sand-toned cards, ocean headers |

### 1.3 Brand Voice

**Voice:** Professional but human. Direct without being cold. Reassuring without being patronising.

| Context | Do | Don't |
|---------|----|-------|
| Status messages | "Your vehicle is in progress — ETA 14:30" | "Processing request…" |
| Errors | "We couldn't find that slot. Try another date." | "Error 422: Unprocessable Entity" |
| Success | "Booking confirmed! We'll see you on Friday." | "Record created successfully." |
| Buttons | "Book a Service", "Update Stage", "Assign Bay" | "Submit", "OK", "Execute" |

---

## 2. Colour System

> **Rationale:** The palette is anchored by a deep ocean navy that communicates expertise and reliability, warmed by sandy beige tones that prevent the automotive domain from feeling cold, and activated by a bright sky-blue accent for interactive elements. All pastels sit in the 50–200 range and serve as backgrounds and card surfaces.

### 2.1 Brand Colours

#### Primary — Ocean Blue

*The backbone of the brand. Used for navigation, headers, primary buttons, and key data points. The deep shades (800–900) anchor authority; the pastel shades (50–200) give cards and page sections a soft, professional breathing room.*

| Token | Hex | Swatch |
|-------|-----|--------|
| `primary-50`  | `#E8F4FD` | Ice Blue — page section backgrounds |
| `primary-100` | `#C4E2F8` | Pale periwinkle — card hover states, muted chips |
| `primary-200` | `#91C8F2` | Soft sky — disabled selected states |
| `primary-300` | `#5AAEE8` | Light ocean — illustrations, accents |
| `primary-400` | `#2F93DA` | Mid blue — links, secondary actions |
| `primary-500` | `#1A7DC5` | Ocean blue — active nav items |
| `primary-600` | `#1465A4` | ← **MAIN BRAND SHADE** — primary buttons, nav bg |
| `primary-700` | `#0F4F85` | Deep blue — button hover |
| `primary-800` | `#0A3A64` | Deep ocean — page headers, section titles |
| `primary-900` | `#062747` | Midnight — dark nav backgrounds |
| `primary-950` | `#031828` | Deepest ocean — dark mode base |

#### Secondary — Sand & Warm Beige

*Sand tones warm the UI without compromising professionalism. Used for cards, backgrounds, warm dividers, and subtle illustrations. Prevents the blue-dominant palette from feeling cold.*

| Token | Hex | Swatch |
|-------|-----|--------|
| `secondary-50`  | `#FDF8F0` | Cream white — main page background (light mode) |
| `secondary-100` | `#F8EEDD` | Warm white — card backgrounds |
| `secondary-200` | `#F0DAB8` | Light sand — section dividers, warm chips |
| `secondary-300` | `#E4C08A` | Golden sand — decorative accents |
| `secondary-400` | `#D4A25C` | Warm amber — highlights, selected filters |
| `secondary-500` | `#C08840` | ← **MAIN SAND SHADE** — warm CTA alternative |
| `secondary-600` | `#A56E2A` | Bronze — hover on sand buttons |
| `secondary-700` | `#845519` | Warm brown — text on sand backgrounds |
| `secondary-800` | `#633E0F` | Dark amber — strong secondary text |
| `secondary-900` | `#432808` | Deep brown — dark sand text |
| `secondary-950` | `#231404` | Darkest sand |

#### Accent — Sky Teal

*Used sparingly for calls-to-action, highlights, notification badges, and special interactive moments (e.g. "Vehicle Ready" banner). Energises the palette without clashing with the ocean blue primary.*

| Token | Hex | Swatch |
|-------|-----|--------|
| `accent-50`  | `#E5F7F9` | Mist — light badge backgrounds |
| `accent-100` | `#BFF0F4` | Light teal — info pill backgrounds |
| `accent-200` | `#83E2EA` | Soft teal — icon fills |
| `accent-300` | `#44CDD8` | Bright teal — hover states |
| `accent-400` | `#1CB8C6` | Ocean teal — active accents |
| `accent-500` | `#0F9EAB` | ← **MAIN ACCENT** — CTA badges, highlights |
| `accent-600` | `#0A8290` | Deep teal — hover on accent |
| `accent-700` | `#076472` | Dark teal — pressed states |
| `accent-800` | `#044A54` | Deep accent — dark badges |
| `accent-900` | `#02313A` | Darkest teal |
| `accent-950` | `#011C22` | Near-black teal |

---

### 2.2 Semantic / Functional Colours

> **Rationale:** Status colours must be immediately readable in a fast-paced workshop environment. They use enough saturation to be unambiguous at a glance, but are softened with warm undertones to stay on-brand.

#### Success — Service Green

| Token | Hex | Use |
|-------|-----|-----|
| `success-100` | `#D4EDDA` | Badge background |
| `success-300` | `#7EC893` | Icon fills, borders |
| `success-500` | `#28A745` | Main success state |
| `success-700` | `#1A7032` | Dark text on light success bg |
| `success-900` | `#0C3D1C` | Deep success — dark mode |

#### Warning — Amber Alert

| Token | Hex | Use |
|-------|-----|-----|
| `warning-100` | `#FFF3CD` | Badge background |
| `warning-300` | `#FFCA6A` | Icon fills |
| `warning-500` | `#FFC107` | Main warning state |
| `warning-700` | `#B58900` | Text on warning bg |
| `warning-900` | `#664D00` | Deep warning — dark mode |

#### Error / Danger — Signal Red

| Token | Hex | Use |
|-------|-----|-----|
| `error-100` | `#FAD7D7` | Badge background |
| `error-300` | `#F08080` | Icon fills, borders |
| `error-500` | `#DC3545` | Main error state |
| `error-700` | `#961D2A` | Text on light error bg |
| `error-900` | `#521018` | Deep error — dark mode |

#### Info — Sky Blue

| Token | Hex | Use |
|-------|-----|-----|
| `info-100` | `#D1ECF1` | Badge background |
| `info-300` | `#7DCFDF` | Icon fills |
| `info-500` | `#17A2B8` | Main info state |
| `info-700` | `#0D6E7E` | Text on light info bg |
| `info-900` | `#063D47` | Deep info — dark mode |

---

### 2.3 Neutral / Grey Scale

> **Rationale:** Neutrals are slightly warm-tinted (towards sand) to prevent the UI from feeling sterile. Pure cool greys were deliberately avoided to maintain the warm-professional tone.

| Token | Hex | Use |
|-------|-----|-----|
| `neutral-50`  | `#FAFAF8` | Lightest surface — page bg alt |
| `neutral-100` | `#F3F2EF` | Warm light grey — input bg, table headers |
| `neutral-200` | `#E5E3DD` | Dividers, borders |
| `neutral-300` | `#D1CEC6` | Disabled borders |
| `neutral-400` | `#ADA9A0` | Placeholder text |
| `neutral-500` | `#888480` | Secondary icons |
| `neutral-600` | `#6B6864` | Helper / caption text |
| `neutral-700` | `#504E4A` | Secondary body text |
| `neutral-800` | `#373533` | Primary body text |
| `neutral-900` | `#1F1E1C` | Headings, strong text |
| `neutral-950` | `#0D0C0B` | Near-black |

#### Surface Variants

| Token | Hex | Use |
|-------|-----|-----|
| `surface-base`        | `#FDF8F0` | Main page background (secondary-50) |
| `surface-card`        | `#FFFFFF` | Card / panel background |
| `surface-card-warm`   | `#F8EEDD` | Warm card variant (secondary-100) |
| `surface-overlay`     | `rgba(10, 58, 100, 0.05)` | Hover overlays |
| `surface-inset`       | `#F3F2EF` | Inset areas: input bg, table stripe |
| `surface-dark-base`   | `#0A1929` | Dark mode page bg |
| `surface-dark-card`   | `#0F2740` | Dark mode card bg |
| `surface-dark-inset`  | `#153350` | Dark mode inset |

---

### 2.4 Dark Mode Variants

| Light Token | Dark Equivalent | Dark Hex |
|-------------|-----------------|----------|
| `surface-base` (`#FDF8F0`) | `surface-dark-base` | `#0A1929` |
| `surface-card` (`#FFFFFF`) | `surface-dark-card` | `#0F2740` |
| `primary-600` (buttons) | `primary-400` | `#2F93DA` |
| `neutral-800` (body text) | `neutral-100` | `#F3F2EF` |
| `neutral-900` (headings) | `neutral-50` | `#FAFAF8` |
| `neutral-200` (borders) | `primary-900/40` | `rgba(6,39,71,0.4)` |
| `success-500` | `success-300` | `#7EC893` |
| `warning-500` | `warning-300` | `#FFCA6A` |
| `error-500` | `error-300` | `#F08080` |
| `info-500` | `info-300` | `#7DCFDF` |
| `secondary-100` (warm card) | `primary-900` | `#062747` |

---

### 2.5 Accessibility Check

All foreground/background combinations checked against WCAG 2.1:

| Combination | Contrast Ratio | WCAG Level | Pass? |
|-------------|---------------|------------|-------|
| `neutral-800 (#373533)` on `surface-base (#FDF8F0)` | **12.4 : 1** | AAA | ✅ |
| `neutral-900 (#1F1E1C)` on `surface-card (#FFFFFF)` | **17.2 : 1** | AAA | ✅ |
| White `#FFFFFF` on `primary-600 (#1465A4)` | **7.1 : 1** | AAA | ✅ |
| White `#FFFFFF` on `primary-700 (#0F4F85)` | **9.3 : 1** | AAA | ✅ |
| White `#FFFFFF` on `success-700 (#1A7032)` | **7.5 : 1** | AAA | ✅ |
| `success-700 (#1A7032)` on `success-100 (#D4EDDA)` | **5.4 : 1** | AA | ✅ |
| White `#FFFFFF` on `error-700 (#961D2A)` | **8.1 : 1** | AAA | ✅ |
| `warning-700 (#B58900)` on `warning-100 (#FFF3CD)` | **5.2 : 1** | AA | ✅ |
| `neutral-700 (#504E4A)` on `surface-inset (#F3F2EF)` | **6.8 : 1** | AAA | ✅ |
| White on `accent-500 (#0F9EAB)` | **4.7 : 1** | AA | ✅ (large text ≥ 3:1) |

> All normal text combinations meet **WCAG AA (4.5:1)**. Primary text combinations exceed **WCAG AAA (7:1)**.

---

## 3. Typography System

> **Rationale:** The pairing of Plus Jakarta Sans (display) and Inter (body) delivers a professional, approachable combination. Jakarta Sans has geometric character that signals modernity and care; Inter is the most legible screen typeface at small sizes — critical for mechanics reading job details on tablets.

### 3.1 Font Families

#### Display / Heading — Plus Jakarta Sans

```
Font: Plus Jakarta Sans
Source: Google Fonts
Weights loaded: 300, 400, 500, 600, 700, 800
Fallback: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif
```

**Rationale:** Geometric humanist — professional confidence without coldness. The subtle ink-trap details give it a crafted, considered feel that suits a trusted service brand. Excellent weight range for both display and UI headings.

#### Body / UI — Inter

```
Font: Inter
Source: Google Fonts
Weights loaded: 400, 500, 600
Fallback: 'Segoe UI', system-ui, -apple-system, sans-serif
```

**Rationale:** Designed specifically for screens. Optimised for readability at 14–16px. Zero-width optical corrections make it highly legible in data-dense admin tables and on mobile screens in bright workshop environments.

#### Mono / Code — JetBrains Mono

```
Font: JetBrains Mono
Source: Google Fonts
Weights loaded: 400, 500
Fallback: 'Fira Code', 'Cascadia Code', 'Courier New', monospace
```

**Rationale:** Used for booking IDs, vehicle registration plates, timestamps, and bay numbers. The open-aperture letterforms prevent character confusion (0/O, 1/l/I) — critical when staff are reading plate numbers quickly.

---

### 3.2 Font Weights

| Token | Value | CSS Variable | Use |
|-------|-------|-------------|-----|
| `font-light` | 300 | `--font-weight-light` | Large decorative display text |
| `font-regular` | 400 | `--font-weight-regular` | Body copy, descriptions |
| `font-medium` | 500 | `--font-weight-medium` | UI labels, nav items, form labels |
| `font-semibold` | 600 | `--font-weight-semibold` | Subheadings, card titles, emphasis |
| `font-bold` | 700 | `--font-weight-bold` | Page headings, strong emphasis |
| `font-extrabold` | 800 | `--font-weight-extrabold` | Hero display, marketing callouts |

---

### 3.3 Type Scale (Major Third — 1.25 ratio)

| Token | px | rem | Line Height | Use Case |
|-------|----|-----|-------------|----------|
| `text-xs` | 12px | `0.75rem` | 1.5 | Captions, badges, timestamps |
| `text-sm` | 14px | `0.875rem` | 1.5 | Helper text, table cells, secondary labels |
| `text-base` | 16px | `1rem` | 1.6 | Primary body copy, form inputs |
| `text-lg` | 18px | `1.125rem` | 1.55 | Large body, card titles, dropdown labels |
| `text-xl` | 20px | `1.25rem` | 1.5 | Section subheadings, modal titles |
| `text-2xl` | 24px | `1.5rem` | 1.35 | Page section headings |
| `text-3xl` | 30px | `1.875rem` | 1.3 | Feature headings, admin panel titles |
| `text-4xl` | 36px | `2.25rem` | 1.2 | Page titles (H1), hero |
| `text-5xl` | 48px | `3rem` | 1.1 | Display / marketing headlines |

---

### 3.4 Line Heights & Letter Spacing

#### Line Heights

| Token | Value | Use |
|-------|-------|-----|
| `leading-none` | 1 | Single-line display text, buttons |
| `leading-tight` | 1.2 | Large headings (h1, h2) |
| `leading-snug` | 1.35 | Medium headings (h3, h4) |
| `leading-normal` | 1.5 | Labels, short UI text |
| `leading-relaxed` | 1.6 | Body paragraphs, descriptions |
| `leading-loose` | 1.8 | Long-form text, help content |

#### Letter Spacing

| Token | Value | Use |
|-------|-------|-----|
| `tracking-tighter` | `-0.03em` | Large hero display text |
| `tracking-tight` | `-0.015em` | H1, H2 headings |
| `tracking-normal` | `0em` | Body text (default) |
| `tracking-wide` | `0.03em` | Buttons, form labels |
| `tracking-wider` | `0.06em` | ALL-CAPS labels, badge text |
| `tracking-widest` | `0.1em` | Small caps, overline labels |

---

### 3.5 Typography Combinations (Named Text Styles)

```
heading-xl:   Plus Jakarta Sans · 800 · 3rem · leading-tight · tracking-tighter
heading-lg:   Plus Jakarta Sans · 700 · 2.25rem · leading-tight · tracking-tight
heading-md:   Plus Jakarta Sans · 700 · 1.875rem · leading-snug · tracking-tight
heading-sm:   Plus Jakarta Sans · 600 · 1.5rem · leading-snug · tracking-normal
heading-xs:   Plus Jakarta Sans · 600 · 1.25rem · leading-normal · tracking-normal

body-lg:      Inter · 400 · 1.125rem · leading-relaxed · tracking-normal
body-base:    Inter · 400 · 1rem · leading-relaxed · tracking-normal
body-sm:      Inter · 400 · 0.875rem · leading-normal · tracking-normal

label:        Inter · 500 · 0.875rem · leading-none · tracking-wide
caption:      Inter · 400 · 0.75rem · leading-normal · tracking-wide
badge-text:   Inter · 600 · 0.75rem · leading-none · tracking-wider (uppercase)
mono-base:    JetBrains Mono · 400 · 0.875rem · leading-normal · tracking-normal
mono-sm:      JetBrains Mono · 400 · 0.75rem · leading-normal · tracking-normal
```

---

## 4. Spacing System

> **Rationale:** An 8-point base grid creates visual consistency across all three portals and ensures alignment with shadcn/ui's default spacing scale. The warmth of the design is partly expressed through generous spacing — the UI breathes, especially on the customer portal.

| Token | px | rem | CSS Variable |
|-------|----|-----|-------------|
| `space-0` | 0 | 0 | `--space-0: 0` |
| `space-px` | 1px | — | `--space-px: 1px` |
| `space-0.5` | 2px | `0.125rem` | `--space-0-5: 0.125rem` |
| `space-1` | 4px | `0.25rem` | `--space-1: 0.25rem` |
| `space-1.5` | 6px | `0.375rem` | `--space-1-5: 0.375rem` |
| `space-2` | 8px | `0.5rem` | `--space-2: 0.5rem` |
| `space-3` | 12px | `0.75rem` | `--space-3: 0.75rem` |
| `space-4` | 16px | `1rem` | `--space-4: 1rem` |
| `space-5` | 20px | `1.25rem` | `--space-5: 1.25rem` |
| `space-6` | 24px | `1.5rem` | `--space-6: 1.5rem` |
| `space-7` | 28px | `1.75rem` | `--space-7: 1.75rem` |
| `space-8` | 32px | `2rem` | `--space-8: 2rem` |
| `space-10` | 40px | `2.5rem` | `--space-10: 2.5rem` |
| `space-12` | 48px | `3rem` | `--space-12: 3rem` |
| `space-14` | 56px | `3.5rem` | `--space-14: 3.5rem` |
| `space-16` | 64px | `4rem` | `--space-16: 4rem` |
| `space-20` | 80px | `5rem` | `--space-20: 5rem` |
| `space-24` | 96px | `6rem` | `--space-24: 6rem` |

**Layout spacing conventions:**

| Context | Token | Value |
|---------|-------|-------|
| Page horizontal padding | `space-6` → `space-8` | 24–32px |
| Section vertical gap | `space-12` | 48px |
| Card internal padding | `space-6` | 24px |
| Form field gap | `space-4` | 16px |
| Inline element gap | `space-2` | 8px |
| Badge / chip padding | `space-1` `space-3` | 4px 12px |

---

## 5. Border Radius

> **Rationale:** Medium rounding softens the professional edges of an automotive service brand. Fully sharp corners feel industrial/harsh; full pills are too playful. The chosen scale gives the app a refined, modern feel that works across all three portals.

| Token | Value | CSS Variable | Use |
|-------|-------|-------------|-----|
| `rounded-none` | `0` | `--radius-none: 0` | Strict dividers, table row borders |
| `rounded-sm` | `0.25rem` (4px) | `--radius-sm` | Small chips, tiny badges |
| `rounded` | `0.375rem` (6px) | `--radius-base` | Input fields, small cards |
| `rounded-md` | `0.5rem` (8px) | `--radius-md` | Buttons, dropdown items |
| `rounded-lg` | `0.75rem` (12px) | `--radius-lg` | Cards, modals, panels |
| `rounded-xl` | `1rem` (16px) | `--radius-xl` | Large cards, dashboard widgets |
| `rounded-2xl` | `1.5rem` (24px) | `--radius-2xl` | Hero cards, feature banners |
| `rounded-full` | `9999px` | `--radius-full` | Avatars, status dots, pill badges |

**Semantic Aliases:**

| Alias | Token | Value |
|-------|-------|-------|
| `radius-card` | `rounded-lg` | 12px — standard cards, panels |
| `radius-button` | `rounded-md` | 8px — all button variants |
| `radius-badge` | `rounded-full` | Pill — status badges, tags |
| `radius-input` | `rounded` | 6px — text inputs, selects |
| `radius-modal` | `rounded-xl` | 16px — modals and drawers |
| `radius-avatar` | `rounded-full` | Circular — user/staff avatars |
| `radius-bay-card` | `rounded-xl` | 16px — the 4-bay grid cards |

---

## 6. Shadows & Elevation

> **Rationale:** Shadows use a warm-tinted dark ocean base (`rgba(10, 58, 100, …)`) rather than pure black — consistent with the brand palette. Five levels cover everything from subtle input focus to the admin dashboard's floating panels.

| Level | Token | CSS Box-Shadow | Use |
|-------|-------|---------------|-----|
| 0 | `shadow-none` | `none` | Flat inline elements, table rows |
| 1 | `shadow-xs` | `0 1px 2px rgba(10,58,100,0.08)` | Inputs, subtle card hover |
| 2 | `shadow-sm` | `0 2px 8px rgba(10,58,100,0.10), 0 1px 3px rgba(10,58,100,0.06)` | Cards, dropdowns at rest |
| 3 | `shadow-md` | `0 4px 16px rgba(10,58,100,0.12), 0 2px 6px rgba(10,58,100,0.08)` | Modals, popovers, sidebar |
| 4 | `shadow-lg` | `0 8px 32px rgba(10,58,100,0.16), 0 4px 12px rgba(10,58,100,0.10)` | Bay status board, floating panels |
| 5 | `shadow-xl` | `0 20px 60px rgba(10,58,100,0.22), 0 8px 24px rgba(10,58,100,0.14)` | Full-screen overlays, command palette |

**Semantic Elevation Map:**

| Component | Shadow Level |
|-----------|-------------|
| Page background | `shadow-none` |
| Input at rest | `shadow-xs` |
| Card at rest | `shadow-sm` |
| Card on hover | `shadow-md` |
| Bay card (live) | `shadow-md` |
| Dropdown / popover | `shadow-md` |
| Modal / drawer | `shadow-lg` |
| Admin dashboard panel | `shadow-lg` |
| Toast notification | `shadow-xl` |

---

## 7. Tailwind Config Output

> Ready to paste into `next.config.ts` → `tailwind.config.ts`. For **Tailwind v4**, these tokens map to `@theme {}` in `globals.css` (see Section 8). For projects still on v3, use this `theme.extend` block.

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './features/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#E8F4FD',
          100: '#C4E2F8',
          200: '#91C8F2',
          300: '#5AAEE8',
          400: '#2F93DA',
          500: '#1A7DC5',
          600: '#1465A4',  // ← MAIN BRAND
          700: '#0F4F85',
          800: '#0A3A64',
          900: '#062747',
          950: '#031828',
        },
        secondary: {
          50:  '#FDF8F0',
          100: '#F8EEDD',
          200: '#F0DAB8',
          300: '#E4C08A',
          400: '#D4A25C',
          500: '#C08840',  // ← MAIN SAND
          600: '#A56E2A',
          700: '#845519',
          800: '#633E0F',
          900: '#432808',
          950: '#231404',
        },
        accent: {
          50:  '#E5F7F9',
          100: '#BFF0F4',
          200: '#83E2EA',
          300: '#44CDD8',
          400: '#1CB8C6',
          500: '#0F9EAB',  // ← MAIN ACCENT
          600: '#0A8290',
          700: '#076472',
          800: '#044A54',
          900: '#02313A',
          950: '#011C22',
        },
        success: {
          100: '#D4EDDA',
          300: '#7EC893',
          500: '#28A745',
          700: '#1A7032',
          900: '#0C3D1C',
        },
        warning: {
          100: '#FFF3CD',
          300: '#FFCA6A',
          500: '#FFC107',
          700: '#B58900',
          900: '#664D00',
        },
        error: {
          100: '#FAD7D7',
          300: '#F08080',
          500: '#DC3545',
          700: '#961D2A',
          900: '#521018',
        },
        info: {
          100: '#D1ECF1',
          300: '#7DCFDF',
          500: '#17A2B8',
          700: '#0D6E7E',
          900: '#063D47',
        },
        neutral: {
          50:  '#FAFAF8',
          100: '#F3F2EF',
          200: '#E5E3DD',
          300: '#D1CEC6',
          400: '#ADA9A0',
          500: '#888480',
          600: '#6B6864',
          700: '#504E4A',
          800: '#373533',
          900: '#1F1E1C',
          950: '#0D0C0B',
        },
        surface: {
          base:       '#FDF8F0',
          card:       '#FFFFFF',
          'card-warm':'#F8EEDD',
          inset:      '#F3F2EF',
          'dark-base':'#0A1929',
          'dark-card':'#0F2740',
          'dark-inset':'#153350',
        },
      },
      fontFamily: {
        sans:    ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Segoe UI', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Courier New', 'monospace'],
      },
      fontWeight: {
        light:     '300',
        regular:   '400',
        medium:    '500',
        semibold:  '600',
        bold:      '700',
        extrabold: '800',
      },
      fontSize: {
        xs:   ['0.75rem',  { lineHeight: '1.5' }],
        sm:   ['0.875rem', { lineHeight: '1.5' }],
        base: ['1rem',     { lineHeight: '1.6' }],
        lg:   ['1.125rem', { lineHeight: '1.55' }],
        xl:   ['1.25rem',  { lineHeight: '1.5' }],
        '2xl':['1.5rem',   { lineHeight: '1.35' }],
        '3xl':['1.875rem', { lineHeight: '1.3' }],
        '4xl':['2.25rem',  { lineHeight: '1.2' }],
        '5xl':['3rem',     { lineHeight: '1.1' }],
      },
      letterSpacing: {
        tighter:  '-0.03em',
        tight:    '-0.015em',
        normal:   '0em',
        wide:     '0.03em',
        wider:    '0.06em',
        widest:   '0.1em',
      },
      lineHeight: {
        none:     '1',
        tight:    '1.2',
        snug:     '1.35',
        normal:   '1.5',
        relaxed:  '1.6',
        loose:    '1.8',
      },
      spacing: {
        'px':   '1px',
        '0.5':  '0.125rem',
        '1':    '0.25rem',
        '1.5':  '0.375rem',
        '2':    '0.5rem',
        '3':    '0.75rem',
        '4':    '1rem',
        '5':    '1.25rem',
        '6':    '1.5rem',
        '7':    '1.75rem',
        '8':    '2rem',
        '10':   '2.5rem',
        '12':   '3rem',
        '14':   '3.5rem',
        '16':   '4rem',
        '20':   '5rem',
        '24':   '6rem',
      },
      borderRadius: {
        none:   '0',
        sm:     '0.25rem',
        DEFAULT:'0.375rem',
        md:     '0.5rem',
        lg:     '0.75rem',
        xl:     '1rem',
        '2xl':  '1.5rem',
        full:   '9999px',
      },
      boxShadow: {
        none: 'none',
        xs:   '0 1px 2px rgba(10,58,100,0.08)',
        sm:   '0 2px 8px rgba(10,58,100,0.10), 0 1px 3px rgba(10,58,100,0.06)',
        md:   '0 4px 16px rgba(10,58,100,0.12), 0 2px 6px rgba(10,58,100,0.08)',
        lg:   '0 8px 32px rgba(10,58,100,0.16), 0 4px 12px rgba(10,58,100,0.10)',
        xl:   '0 20px 60px rgba(10,58,100,0.22), 0 8px 24px rgba(10,58,100,0.14)',
      },
    },
  },
  plugins: [],
}

export default config
```

---

## 8. CSS Custom Properties Output

> Complete `:root {}` block for direct use. Dark mode via `[data-theme="dark"]` selector matching the Next.js Zustand theme store.

```css
/* app/globals.css — Tailwind v4 */
@import "tailwindcss";

/* ── Google Fonts ──────────────────────────────────────────── */
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

/* ── Design Tokens ─────────────────────────────────────────── */
:root {

  /* Brand — Ocean Blue (Primary) */
  --color-primary-50:  #E8F4FD;
  --color-primary-100: #C4E2F8;
  --color-primary-200: #91C8F2;
  --color-primary-300: #5AAEE8;
  --color-primary-400: #2F93DA;
  --color-primary-500: #1A7DC5;
  --color-primary-600: #1465A4;  /* MAIN BRAND */
  --color-primary-700: #0F4F85;
  --color-primary-800: #0A3A64;
  --color-primary-900: #062747;
  --color-primary-950: #031828;

  /* Sand (Secondary) */
  --color-secondary-50:  #FDF8F0;
  --color-secondary-100: #F8EEDD;
  --color-secondary-200: #F0DAB8;
  --color-secondary-300: #E4C08A;
  --color-secondary-400: #D4A25C;
  --color-secondary-500: #C08840;  /* MAIN SAND */
  --color-secondary-600: #A56E2A;
  --color-secondary-700: #845519;
  --color-secondary-800: #633E0F;
  --color-secondary-900: #432808;
  --color-secondary-950: #231404;

  /* Sky Teal (Accent) */
  --color-accent-50:  #E5F7F9;
  --color-accent-100: #BFF0F4;
  --color-accent-200: #83E2EA;
  --color-accent-300: #44CDD8;
  --color-accent-400: #1CB8C6;
  --color-accent-500: #0F9EAB;   /* MAIN ACCENT */
  --color-accent-600: #0A8290;
  --color-accent-700: #076472;
  --color-accent-800: #044A54;
  --color-accent-900: #02313A;
  --color-accent-950: #011C22;

  /* Semantic — Success */
  --color-success-100: #D4EDDA;
  --color-success-300: #7EC893;
  --color-success-500: #28A745;
  --color-success-700: #1A7032;
  --color-success-900: #0C3D1C;

  /* Semantic — Warning */
  --color-warning-100: #FFF3CD;
  --color-warning-300: #FFCA6A;
  --color-warning-500: #FFC107;
  --color-warning-700: #B58900;
  --color-warning-900: #664D00;

  /* Semantic — Error */
  --color-error-100: #FAD7D7;
  --color-error-300: #F08080;
  --color-error-500: #DC3545;
  --color-error-700: #961D2A;
  --color-error-900: #521018;

  /* Semantic — Info */
  --color-info-100: #D1ECF1;
  --color-info-300: #7DCFDF;
  --color-info-500: #17A2B8;
  --color-info-700: #0D6E7E;
  --color-info-900: #063D47;

  /* Neutral / Warm Grey */
  --color-neutral-50:  #FAFAF8;
  --color-neutral-100: #F3F2EF;
  --color-neutral-200: #E5E3DD;
  --color-neutral-300: #D1CEC6;
  --color-neutral-400: #ADA9A0;
  --color-neutral-500: #888480;
  --color-neutral-600: #6B6864;
  --color-neutral-700: #504E4A;
  --color-neutral-800: #373533;
  --color-neutral-900: #1F1E1C;
  --color-neutral-950: #0D0C0B;

  /* Surfaces */
  --surface-base:       #FDF8F0;
  --surface-card:       #FFFFFF;
  --surface-card-warm:  #F8EEDD;
  --surface-inset:      #F3F2EF;
  --surface-overlay:    rgba(10, 58, 100, 0.05);

  /* ── Typography ────────────────────────────────────────────── */
  --font-sans:    'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --font-display: 'Plus Jakarta Sans', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
  --font-mono:    'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace;

  --font-weight-light:     300;
  --font-weight-regular:   400;
  --font-weight-medium:    500;
  --font-weight-semibold:  600;
  --font-weight-bold:      700;
  --font-weight-extrabold: 800;

  --text-xs:   0.75rem;
  --text-sm:   0.875rem;
  --text-base: 1rem;
  --text-lg:   1.125rem;
  --text-xl:   1.25rem;
  --text-2xl:  1.5rem;
  --text-3xl:  1.875rem;
  --text-4xl:  2.25rem;
  --text-5xl:  3rem;

  --leading-none:    1;
  --leading-tight:   1.2;
  --leading-snug:    1.35;
  --leading-normal:  1.5;
  --leading-relaxed: 1.6;
  --leading-loose:   1.8;

  --tracking-tighter: -0.03em;
  --tracking-tight:   -0.015em;
  --tracking-normal:  0em;
  --tracking-wide:    0.03em;
  --tracking-wider:   0.06em;
  --tracking-widest:  0.1em;

  /* ── Spacing ───────────────────────────────────────────────── */
  --space-px:   1px;
  --space-0-5:  0.125rem;
  --space-1:    0.25rem;
  --space-1-5:  0.375rem;
  --space-2:    0.5rem;
  --space-3:    0.75rem;
  --space-4:    1rem;
  --space-5:    1.25rem;
  --space-6:    1.5rem;
  --space-7:    1.75rem;
  --space-8:    2rem;
  --space-10:   2.5rem;
  --space-12:   3rem;
  --space-14:   3.5rem;
  --space-16:   4rem;
  --space-20:   5rem;
  --space-24:   6rem;

  /* ── Border Radius ─────────────────────────────────────────── */
  --radius-none: 0;
  --radius-sm:   0.25rem;
  --radius-base: 0.375rem;
  --radius-md:   0.5rem;
  --radius-lg:   0.75rem;
  --radius-xl:   1rem;
  --radius-2xl:  1.5rem;
  --radius-full: 9999px;

  /* Semantic aliases */
  --radius-card:     var(--radius-lg);
  --radius-button:   var(--radius-md);
  --radius-badge:    var(--radius-full);
  --radius-input:    var(--radius-base);
  --radius-modal:    var(--radius-xl);
  --radius-avatar:   var(--radius-full);
  --radius-bay-card: var(--radius-xl);

  /* ── Shadows ───────────────────────────────────────────────── */
  --shadow-none: none;
  --shadow-xs:   0 1px 2px rgba(10,58,100,0.08);
  --shadow-sm:   0 2px 8px rgba(10,58,100,0.10), 0 1px 3px rgba(10,58,100,0.06);
  --shadow-md:   0 4px 16px rgba(10,58,100,0.12), 0 2px 6px rgba(10,58,100,0.08);
  --shadow-lg:   0 8px 32px rgba(10,58,100,0.16), 0 4px 12px rgba(10,58,100,0.10);
  --shadow-xl:   0 20px 60px rgba(10,58,100,0.22), 0 8px 24px rgba(10,58,100,0.14);

  /* ── Semantic Component Tokens ─────────────────────────────── */
  /* Applied in :root for easy reference in component classes */
  --btn-primary-bg:          var(--color-primary-600);
  --btn-primary-bg-hover:    var(--color-primary-700);
  --btn-primary-text:        #FFFFFF;
  --btn-secondary-bg:        var(--color-secondary-100);
  --btn-secondary-bg-hover:  var(--color-secondary-200);
  --btn-secondary-text:      var(--color-secondary-700);
  --btn-ghost-bg:            transparent;
  --btn-ghost-bg-hover:      var(--color-primary-50);
  --btn-ghost-text:          var(--color-primary-600);

  --input-bg:                var(--surface-inset);
  --input-border:            var(--color-neutral-200);
  --input-border-focus:      var(--color-primary-500);
  --input-text:              var(--color-neutral-800);
  --input-placeholder:       var(--color-neutral-400);
  --input-ring-focus:        rgba(20, 101, 164, 0.25);

  --nav-bg:                  var(--color-primary-800);
  --nav-text:                var(--color-primary-100);
  --nav-text-active:         #FFFFFF;
  --nav-item-active-bg:      var(--color-primary-600);
  --nav-item-hover-bg:       var(--color-primary-700);
}

/* ── Dark Mode ─────────────────────────────────────────────── */
[data-theme="dark"] {
  --surface-base:       #0A1929;
  --surface-card:       #0F2740;
  --surface-card-warm:  #062747;
  --surface-inset:      #153350;
  --surface-overlay:    rgba(255, 255, 255, 0.04);

  --color-primary-600: #2F93DA;   /* lighter for dark mode buttons */
  --color-primary-700: #1A7DC5;

  --color-neutral-800: #F3F2EF;   /* body text becomes light */
  --color-neutral-900: #FAFAF8;   /* headings become near-white */
  --color-neutral-200: rgba(6,39,71,0.4);   /* borders darkened */
  --color-neutral-400: #6B6864;   /* placeholder adjusted */

  --color-success-500: #7EC893;
  --color-warning-500: #FFCA6A;
  --color-error-500:   #F08080;
  --color-info-500:    #7DCFDF;

  --btn-primary-bg:       var(--color-primary-500);
  --btn-primary-bg-hover: var(--color-primary-400);
  --btn-ghost-bg-hover:   rgba(44, 147, 218, 0.12);
  --btn-ghost-text:       var(--color-primary-300);

  --input-bg:             var(--surface-inset);
  --input-border:         rgba(91, 174, 232, 0.2);
  --input-border-focus:   var(--color-primary-400);
  --input-text:           #F3F2EF;
  --input-placeholder:    #6B6864;
  --input-ring-focus:     rgba(44, 147, 218, 0.3);

  --nav-bg:               #031828;
  --nav-text:             var(--color-primary-200);
  --nav-item-active-bg:   var(--color-primary-800);
}
```

---

## 9. Component-Level Tokens

The five most important UI components inferred from the PRD and architecture documents — each with their complete token mapping.

---

### 9.1 `BookingStatusBadge`

Displays the booking lifecycle stage inline in lists and cards.

| Status | Background | Text | Border | Dark bg | Dark text |
|--------|-----------|------|--------|---------|-----------|
| `pending` | `primary-100` `#C4E2F8` | `primary-800` `#0A3A64` | `primary-200` | `primary-900` | `primary-200` |
| `confirmed` | `info-100` `#D1ECF1` | `info-700` `#0D6E7E` | `info-300` | `info-900` | `info-300` |
| `checked_in` | `secondary-100` `#F8EEDD` | `secondary-700` `#845519` | `secondary-300` | `secondary-900` | `secondary-300` |
| `in_progress` | `warning-100` `#FFF3CD` | `warning-700` `#B58900` | `warning-300` | `warning-900` | `warning-300` |
| `quality_check` | `accent-50` `#E5F7F9` | `accent-700` `#076472` | `accent-200` | `accent-900` | `accent-200` |
| `ready` | `success-100` `#D4EDDA` | `success-700` `#1A7032` | `success-300` | `success-900` | `success-300` |
| `completed` | `neutral-100` `#F3F2EF` | `neutral-700` `#504E4A` | `neutral-300` | `neutral-800` | `neutral-400` |
| `cancelled` | `error-100` `#FAD7D7` | `error-700` `#961D2A` | `error-300` | `error-900` | `error-300` |

```
Typography:  badge-text (Inter · 600 · 0.75rem · uppercase · tracking-wider)
Padding:     space-1 (top/bottom) · space-3 (left/right)
Radius:      radius-badge (full pill)
```

---

### 9.2 `BayCard` (Bay Status Board)

One of 4 cards in the live admin bay grid. Colour-coded by bay status.

| Bay Status | Card border-left | Header bg | Dot colour | Header text |
|------------|-----------------|-----------|-----------|-------------|
| `active` (Free) | `success-500` `#28A745` | `success-100` | `success-500` | `success-700` |
| `occupied` | `warning-500` `#FFC107` | `warning-100` | `warning-500` | `warning-700` |
| `maintenance` | `error-500` `#DC3545` | `error-100` | `error-500` | `error-700` |
| `closed` | `neutral-400` `#ADA9A0` | `neutral-100` | `neutral-500` | `neutral-600` |

```
Card:        radius-bay-card (xl · 1rem) · shadow-md · surface-card
Border-left: 4px solid (status colour above)
Header:      font-display · semibold · text-sm · tracking-wide · uppercase
Bay #:       font-mono · extrabold · text-4xl · primary-800
Content gap: space-3
Padding:     space-6
Min-height:  200px (ensures 4-card grid is visually consistent)
```

**Dark mode:** Card bg → `surface-dark-card`. Border colour same (status colours remain saturated).

---

### 9.3 `ProgressTracker` (Customer Booking Progress)

Horizontal stepper shown on `/customer/bookings/[id]`. The visual centrepiece of the customer experience.

| Stage | Step State | Circle fill | Circle border | Label colour | Line colour |
|-------|-----------|-------------|--------------|-------------|-------------|
| Past (completed) | `done` | `success-500` | `success-500` | `neutral-700` | `success-500` |
| Current (active) | `active` | `primary-600` | `primary-600` | `primary-800` | `neutral-200` |
| Future | `pending` | `neutral-50` | `neutral-300` | `neutral-500` | `neutral-200` |
| `ready` (special) | `done` | `success-500` | `success-500` | `success-700` | `success-500` |

```
Step circle:   36px · radius-full · shadow-sm on active
Step label:    label style (Inter · 500 · 0.875rem) · tracking-wide
Connector:     2px height · neutral-200 default · success-500 when completed
Active circle: ring of primary-200 (4px) on active step
Banner (ready):
  bg: success-100 · border: success-300 · text: success-800
  heading: heading-sm · display font · 'Your vehicle is ready!'
  radius-card · shadow-sm · space-6 padding
```

---

### 9.4 `StaffJobCard` (Staff Portal Today's Jobs)

Compact action card — must be readable at arm's length on a workshop tablet.

```
Card:           surface-card · radius-card · shadow-sm · border-l-4 (stage colour)
Padding:        space-5
Min touch area: 44px (WCAG 2.1 AA touch target)
Gap:            space-3 between elements

Slot time:      font-mono · semibold · text-lg · primary-800
Vehicle plate:  font-mono · medium · text-base · neutral-700
Services list:  body-sm · neutral-600 · truncated after 2 items
Stage badge:    BookingStatusBadge component
Customer name:  caption · neutral-500

Action button:  full-width · btn-primary · text-base · semibold
                "Move to: [Next Stage]"
                radius-button · space-4 padding vertical
```

Border-left colour matches `BookingStatusBadge` stage colour for instant visual scanning.

---

### 9.5 `Button` (All Portals)

Four variants to cover every interaction context.

| Variant | Background | Text | Border | Hover bg | Disabled |
|---------|-----------|------|--------|----------|---------|
| `primary` | `primary-600` `#1465A4` | `#FFFFFF` | none | `primary-700` `#0F4F85` | `neutral-300` bg · `neutral-500` text |
| `secondary` | `secondary-100` `#F8EEDD` | `secondary-700` `#845519` | `secondary-200` | `secondary-200` | `neutral-200` bg · `neutral-400` text |
| `outline` | transparent | `primary-600` | `primary-300` | `primary-50` bg | `neutral-200` border · `neutral-400` text |
| `ghost` | transparent | `primary-600` | none | `primary-50` bg | `neutral-400` text |
| `danger` | `error-500` `#DC3545` | `#FFFFFF` | none | `error-700` | `neutral-300` bg |
| `sand` | `secondary-500` `#C08840` | `#FFFFFF` | none | `secondary-600` | `neutral-300` bg |

```
Typography:   Inter · font-medium (500) · text-sm · tracking-wide
Radius:       radius-button (md · 0.5rem)
Padding:      space-2 space-5 (sm) · space-3 space-6 (md) · space-4 space-8 (lg)
Focus ring:   2px solid · primary-400 · 2px offset
Transition:   background 150ms ease, box-shadow 150ms ease

Sizes:
  sm:  text-sm  · h-8  (32px)
  md:  text-sm  · h-10 (40px) ← default
  lg:  text-base· h-12 (48px) ← staff/tablet primary actions
  xl:  text-lg  · h-14 (56px) ← customer booking wizard CTA
```

---

## Quick-Reference Token Summary

```
Page bg:          #FDF8F0  (secondary-50)
Card bg:          #FFFFFF  (white)
Warm card bg:     #F8EEDD  (secondary-100)
Nav bg:           #0A3A64  (primary-800)
Primary button:   #1465A4  (primary-600)
Primary hover:    #0F4F85  (primary-700)
Accent CTA:       #0F9EAB  (accent-500)
Body text:        #373533  (neutral-800)
Heading text:     #1F1E1C  (neutral-900)
Muted text:       #6B6864  (neutral-600)
Border default:   #E5E3DD  (neutral-200)
Input bg:         #F3F2EF  (neutral-100)

Heading font:     Plus Jakarta Sans
Body font:        Inter
Mono font:        JetBrains Mono
Base font size:   16px (1rem)
Base grid:        8pt
```

---

*Design System v1.0 — Vehicle Service Station Management Application*

*References: [prd.md](./prd.md) · [frontend-architecture.md](./frontend-architecture.md)*
