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
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Legacy aliases — kept so any older component still resolves. New code
        // should prefer the semantic tokens below.
        gray: {
          200: "#D5DAE1",
        },
        black: {
          DEFAULT: "#000",
          500: "#1D2235",
        },
        blue: {
          500: "#2b77e7",
        },

        // ─── Semantic: surfaces (dark theme) ──────────────────────────
        surface: {
          base:     "#0a0a0e", // page background — set on every <section> wrapper
          elevated: "#13131a", // cards, modals, popovers — one layer above base
          overlay:  "#1a1a24", // nested chrome (tooltips, picker rows, sub-cards)
        },

        // ─── Semantic: foreground ─────────────────────────────────────
        fg: {
          primary:   "#f1f5f9", // body text + h1/h2 (mapped to slate-100)
          secondary: "#cbd5e1", // sub-titles, label text          (slate-300)
          muted:     "#64748b", // captions, helper copy           (slate-500)
        },

        // ─── Semantic: lines / borders ────────────────────────────────
        // Bound to CSS vars from tokens.css so a future token flip updates
        // every border at once. Legacy class names (border-line,
        // border-line-strong) resolve here unchanged.
        line: {
          DEFAULT: "var(--line)",        // ~rgba(255,255,255,0.08) — hairline
          strong:  "var(--line-strong)", // ~rgba(255,255,255,0.16) — emphasis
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
          DEFAULT: "var(--accent)",
          ink:     "var(--accent-ink)",
          amber:   "#fbbf24",
          rose:    "#fb7185",
          fuchsia: "#d946ef",
          cyan:    "#22d3ee",
          emerald: "#34d399",
        },

        // ─── Redesign kit scalar tokens ───────────────────────────────
        // `extend.colors` deep-merges with Tailwind's defaults, so adding
        // these keys does NOT drop Tailwind's rose-50..900, amber-*, etc.
        bg:            "var(--bg)",
        "surface-1":   "var(--surface-1)",
        "surface-2":   "var(--surface-2)",
        "ink-1":       "var(--text-1)",
        "ink-2":       "var(--text-2)",
        "ink-3":       "var(--text-3)",
        rose: {
          brand: "var(--rose)", // kit: text-rose-brand — merges with default rose scale
        },
      },

      fontFamily: {
        worksans: ["Work Sans", "sans-serif"],
        poppins:  ['Poppins', "sans-serif"],
        // Kit primary families — Geist for UI, Instrument Serif italic as
        // an accent face on headings. Linked from Google Fonts in index.html.
        sans:  ["Geist", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["Instrument Serif", "ui-serif", "Georgia", "serif"],
        // Mono used for tabular numerics + eyebrows.
        mono:  ['Geist Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },

      // ─── Type ramp ─────────────────────────────────────────────────
      // Display/h1/h2 bind to the fluid tokens from tokens.css so they
      // scale smoothly across viewports. h3/body/caption stay on the
      // existing fixed scale.
      fontSize: {
        display: ['var(--fs-display)', { lineHeight: '0.92', letterSpacing: '-0.045em' }],
        h1:      ['var(--fs-h1)',      { lineHeight: '1',    letterSpacing: '-0.035em' }],
        h2:      ['var(--fs-h2)',      { lineHeight: '1.05', letterSpacing: '-0.03em'  }],
        h3:      ['1.25rem',  { lineHeight: '1.3', fontWeight: '600' }], // 20px
        body:    ['0.9375rem',{ lineHeight: '1.6' }],                    // 15px — comfortable read
        caption: ['0.75rem',  { lineHeight: '1.4' }],                    // 12px — chips, helper text
      },

      maxWidth: {
        container: "var(--container)",
      },

      boxShadow: {
        // Legacy.
        card:     '0px 1px 2px 0px rgba(0, 0, 0, 0.05)',
        // New semantic ramp.
        subtle:   '0 1px 2px rgba(0,0,0,0.4)',
        elevated: '0 8px 24px -8px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.3)',
        glow:     '0 0 24px -4px rgba(251, 113, 133, 0.35)', // rose-400 halo for hover states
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

      keyframes: {
        marquee: {
          from: { transform: "translateX(0)" },
          to:   { transform: "translateX(-50%)" },
        },
      },

      animation: {
        marquee: "marquee var(--marquee-duration, 40s) linear infinite",
      },
    },
  },
  plugins: [],
}
