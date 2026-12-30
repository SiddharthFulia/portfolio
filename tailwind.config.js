/** @type {import('tailwindcss').Config}
 *
 * Design tokens — three layers:
 *   1. Primitive    — Tailwind's defaults (slate, amber, rose, etc.) — DO NOT redefine,
 *                     just reference them through the semantic + component layers below.
 *   2. Semantic     — surface / fg / line / accent / state aliases. Use these everywhere
 *                     a UI surface or text colour is needed. They're stable across themes
 *                     so a future light-mode flip only edits this file.
 *   3. Component    — class helpers like luxe-card / btn-primary live in styles/luxe.css
 *                     via @layer components. Each one consumes the semantic tokens above.
 *
 * Custom spacing values are banned by convention — pick from Tailwind's default
 * 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px scale. If you need a value outside the scale,
 * write it inline with arbitrary values (e.g. `mt-[18px]`) so it doesn't pollute tokens.
 *
 * Redesign kit (Dec 2026) merge: kit tokens live alongside legacy tokens.
 * Kit CSS vars are defined in src/styles/tokens.css. The `line` and `accent`
 * keys below carry both legacy variant names (amber/rose/fuchsia/cyan/emerald,
 * strong) AND the kit's DEFAULT + ink scalar forms. `rose: { brand }` is an
 * extend-merge over Tailwind's default rose-50..900 scale — both still resolve.
 */
// Colours that already carry their own transparency, so `border-line/60` works too.
const mix = (name) => ({ opacityValue = 1 }) => `color-mix(in srgb, var(${name}) calc(${opacityValue} * 100%), transparent)`;

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "!./src/data/labCode/**", // code to copy, not code of this site
  ],
  theme: {
    extend: {
      opacity: { 8: '0.08', 12: '0.12' },
      colors: {
        // Used by .input and .neo-btn in index.css; gray-200 is also the border
        // colour Tailwind's reset gives every element. New code should prefer
        // the semantic tokens below.
        gray: {
          200: "#D5DAE1",
        },
        blue: {
          500: "#2b77e7",
        },

        // ─── Semantic: surfaces (theme-aware via tokens.css channels) ──
        surface: {
          base:     "rgb(var(--bg-c) / <alpha-value>)",        // page background
          elevated: "rgb(var(--surface-1-c) / <alpha-value>)", // cards, modals, popovers
          overlay:  "rgb(var(--surface-2-c) / <alpha-value>)", // nested chrome
        },

        // ─── Semantic: foreground (theme-aware) ───────────────────────
        fg: {
          primary:   "rgb(var(--ink-1-c) / <alpha-value>)", // body text + h1/h2
          secondary: "rgb(var(--ink-2-c) / <alpha-value>)", // sub-titles, label text
          muted:     "rgb(var(--ink-3-c) / <alpha-value>)", // captions, helper copy
        },

        // ─── Semantic: lines / borders ────────────────────────────────
        // Bound to CSS vars from tokens.css so a future token flip updates
        // every border at once. Legacy class names (border-line,
        // border-line-strong) resolve here unchanged.
        line: {
          DEFAULT: mix("--line"),        // ~rgba(255,255,255,0.08) — hairline
          strong:  mix("--line-strong"), // ~rgba(255,255,255,0.16) — emphasis
        },

        // ─── Semantic: accents ────────────────────────────────────────
        // Each accent has a defined emotional weight:
        //   amber   — primary brand, hero gradients, CTAs
        //   rose    — secondary brand, gradient stops, alerts
        //   fuchsia — tertiary brand, accent only
        //   cyan    — admin / settings / vault visuals
        //   emerald — success / ready / healthy states
        // DEFAULT + ink are the redesign kit's scalar brand — `bg-accent`
        // and `text-accent-ink` come from these.
        accent: {
          DEFAULT: "rgb(var(--accent-c) / <alpha-value>)",
          ink:     "rgb(var(--accent-ink-c) / <alpha-value>)",
          amber:   "#fbbf24",
          rose:    "#fb7185",
          fuchsia: "#d946ef",
          cyan:    "#22d3ee",
          emerald: "#34d399",
        },

        // ─── Redesign kit scalar tokens ───────────────────────────────
        // `extend.colors` deep-merges with Tailwind's defaults, so adding
        // these keys does NOT drop Tailwind's rose-50..900, amber-*, etc.
        // Channel form so `bg-surface-1/60` etc. compose alpha correctly.
        bg:            "rgb(var(--bg-c) / <alpha-value>)",
        "surface-1":   "rgb(var(--surface-1-c) / <alpha-value>)",
        "surface-2":   "rgb(var(--surface-2-c) / <alpha-value>)",
        "ink-1":       "rgb(var(--ink-1-c) / <alpha-value>)",
        "ink-2":       "rgb(var(--ink-2-c) / <alpha-value>)",
        "ink-3":       "rgb(var(--ink-3-c) / <alpha-value>)",
        rose: {
          brand: "var(--rose)", // kit: text-rose-brand — merges with default rose scale
        },
      },

      fontFamily: {
        poppins:  ['Poppins', "sans-serif"],
        // Kit primary families — Geist for UI, Instrument Serif italic as
        // an accent face on headings. Linked from Google Fonts in index.html.
        sans:  ["Geist", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["Instrument Serif", "ui-serif", "Georgia", "serif"],
        // Mono used for tabular numerics + eyebrows.
        mono:  ['Geist Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },

      // ─── Type ramp ─────────────────────────────────────────────────
      // The sizes are the fluid tokens in tokens.css, so a heading scales
      // smoothly from a phone to a wide screen. Every page takes its headings
      // from here: h1 the title of a page, title the same beside a tool, h2 a
      // section, panel a group inside a tool or card, h3 a sub-heading.
      fontSize: {
        display: ['var(--fs-display)', { lineHeight: '0.92', letterSpacing: '-0.045em' }],
        h1:      ['var(--fs-h1)',      { lineHeight: '1.04', letterSpacing: '-0.035em', fontWeight: '600' }],
        title:   ['var(--fs-title)',   { lineHeight: '1.04', letterSpacing: '-0.03em',  fontWeight: '600' }],
        h2:      ['var(--fs-h2)',      { lineHeight: '1.1',  letterSpacing: '-0.03em',  fontWeight: '600' }],
        panel:   ['var(--fs-panel)',   { lineHeight: '1.2',  letterSpacing: '-0.02em',  fontWeight: '600' }],
        h3:      ['var(--fs-h3)',      { lineHeight: '1.3',  letterSpacing: '-0.01em',  fontWeight: '600' }],
        body:    ['0.9375rem',{ lineHeight: '1.6' }],                    // 15px — comfortable read
        caption: ['0.75rem',  { lineHeight: '1.4' }],                    // 12px — chips, helper text
      },

      maxWidth: {
        container: "var(--container)",
      },

      boxShadow: {
        // For .input in index.css.
        card:     '0px 1px 2px 0px rgba(0, 0, 0, 0.05)',
        // New semantic ramp.
        subtle:   '0 1px 2px rgba(0,0,0,0.4)',
        elevated: '0 8px 24px -8px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.3)',
      },

      // ─── Radii — pick from this ramp, don't invent new values ─────────
      borderRadius: {
        // Tailwind defaults give us none/sm/DEFAULT/md/lg/xl/2xl/3xl/full.
        // `card` is the redesign kit's one-knob radius, bound to --radius
        // so changing the token updates every card at once.
        card: "var(--radius)",
      },

      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
}
