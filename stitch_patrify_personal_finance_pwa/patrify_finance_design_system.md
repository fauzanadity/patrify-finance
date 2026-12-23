---
name: "Patrify Finance"
description: "Dark forest-green glassmorphism design system for a mobile-first student personal finance tracker PWA in Indonesian Rupiah."
---

## Overview

Patrify Finance is a calm, tactile personal finance tracker designed for Indonesian university students managing irregular income, monthly obligations, and daily micro-expenses. The visual language pairs a deep forest-green-to-near-black canvas with translucent frosted-glass cards, crisp off-white tabular numbers, and vibrant lime-yellow (`#d4ff5e`) trend accents. Every surface feels lightweight and breathable, keeping financial clarity front and center without visual clutter.

## Colors

The palette anchors on a deep forest near-black ground (`#050d09`) with subtle lime-emerald radial glows at the top edges, layered with translucent dark green glass surfaces and high-contrast off-white typography. Vibrant lime-yellow (`#d4ff5e`) highlights positive trends, active navigation states, and primary confirmations, while warm orange and electric blue distinguish spending categories at a glance.

```yaml
colors:
  background: "#050d09"
  on-background: "#f2f5f0"
  surface: "#08140e"
  on-surface: "#f2f5f0"
  surface-container-low: "#0d1d15"
  surface-container: "#11241a"
  surface-container-high: "#173023"
  surface-container-highest: "#1e3d2d"
  on-surface-variant: "#9eb0a5"
  primary: "#d4ff5e"
  on-primary: "#0b1a00"
  primary-container: "#233608"
  on-primary-container: "#d4ff5e"
  secondary: "#9eb0a5"
  on-secondary: "#050d09"
  outline: "#3b4f43"
  outline-variant: "#233329"
  category-orange: "#ff944d"
  on-category-orange: "#1a0b00"
  category-blue: "#4dc3ff"
  on-category-blue: "#00141f"
  emerald-glow: "#143d27"
  success: "#4ade80"
  on-success: "#001f0c"
  error: "#ff6b6b"
  on-error: "#1f0000"
```

## Typography

A geometric sans-serif (**Alatsi**) gives display balances and headings crisp modern authority, paired with **Instrument Sans** for highly legible Indonesian UI copy, chat bubbles, and secondary labels. **Source Code Pro** supports compact numeric codes when needed. All currency figures (`Rp`), percentages, and dates use `tabular-nums` so numbers align cleanly across cards and rows.

```yaml
typography:
  display-lg:
    fontFamily: "Alatsi"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alatsi"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alatsi"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alatsi"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first fluid layout (`390px` viewport) with `20px` horizontal page gutters and generous bottom padding (`112px`) to clear the floating pill navigation bar. Desktop viewports center the app shell cleanly or expand into a balanced multi-column grid. All spacing adheres to a `4px` / `8px` grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 20px
```

## Elevation & Depth

Depth is achieved through **dark green glassmorphism**: translucent dark surfaces (`bg-surface-container/65`) paired with `backdrop-blur-xl`, ultra-thin `1px` `border-white/10` hairline borders, and subtle top-edge radial emerald illumination. Avoid heavy drop shadows on cards; reserve soft ambient glow only for the floating bottom navigation pill and the primary lime-yellow AI action button.

## Shapes

Generous, friendly corner radii define the glassmorphic cards (`24px`–`28px`), while interactive pills, tabs, badges, and the floating bottom navigation bar use full pill rounding (`9999px`). Nested inner tiles step down to `16px`–`20px` to maintain concentric harmony.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 20px
  lg: 24px
  xl: 28px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and responsive (`120ms`–`220ms`), animating only `transform`, `opacity`, and `color` for pill tabs, chat confirmation actions, and status toggles.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Warm, practical, and tailored to an Indonesian student's daily life. Mix natural Indonesian terms ("Total Saldo Aktif", "Buffer Aman", "Hari ini", "Simpan") with clear English finance labels ("This Month", "Net Income", "Bill Planner", "Spending Footprint") as requested. Format currency consistently as `Rp 500.000` (with dot thousand separators and `tabular-nums`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
