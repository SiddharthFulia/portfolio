// <Button> — site-wide button component (antd-based).
//
// Why this wrapper exists:
//   1) Consistency — every page uses the same component, so styling
//      tweaks happen in one place. No more 50 hand-rolled flavours.
//   2) Bug guard — htmlType defaults to "button". Native HTML treats
//      a button inside a <form> as type="submit" unless told otherwise,
//      which silently submits the form (and on a Vite SPA can look like
//      a full page reload because the URL changes + React tears down).
//      This wrapper hard-defaults the right type so future <form> wraps
//      never re-introduce the reload bug.
//   3) Theme alignment — the project's dark UI doesn't map cleanly to
//      antd's stock light theme. Variants here translate the design
//      language (amber gradient primary, line-bordered ghost, etc.)
//      into a single name.
//
// Usage:
//   import Button from '../components/ui/Button'
//   <Button onClick={fn}>Default</Button>
//   <Button variant="primary" onClick={fn}>Generate</Button>
//   <Button variant="danger" icon={<DeleteOutlined/>} size="small">Delete</Button>
//
// Variants:
//   primary   — amber/rose gradient call-to-action
//   secondary — bordered ghost (default)
//   ghost     — transparent, faint border
//   subtle    — text-only chip
//   success   — emerald, used for "Save / Apply"
//   danger    — rose/red, used for destructive ops
//   accent    — fuchsia/violet, used for non-primary highlights
//   tonal     — accent-tinted chip (selected toggles, copy/share)
//   info      — cyan chip, informational toggles
//   bare      — no look of its own: picture tiles, table cells, map nodes.
//               A plain <button>, so a page can hold a hundred of them.
//
// All other antd Button props pass through (loading, icon, size, block,
// shape, href, target, …).

import { cloneElement, forwardRef, isValidElement } from 'react'
import { Button as AntButton } from 'antd'

// The string baked into Antd's `type` + `danger` props, plus the
// project-level className that tints / strokes the chrome. Keep the
// className list tight — Tailwind classes are easier to read than a
// blob of CSS-in-JS.
// Status variants mix their hue with the theme's ink channel so labels
// read correctly on BOTH themes (bright tint on dark, deep tint on light).
const VARIANTS = {
  primary: {
    type: 'primary',
    className:
      '!bg-accent !border-accent !text-accent-ink ' +
      // darker, not see-through: on paper that made white words hard to read
      'hover:!bg-[color-mix(in_srgb,var(--accent)_92%,black)] hover:!border-[color-mix(in_srgb,var(--accent)_92%,black)]',
  },
  secondary: {
    type: 'default',
    className:
      '!bg-surface-1/60 !border-line-strong !text-ink-1 ' +
      'hover:!bg-surface-2 hover:!border-ink-3/60 hover:!text-ink-1',
  },
  ghost: {
    type: 'default',
    ghost: true,
    className:
      '!border-line-strong !text-ink-2 ' +
      'hover:!border-accent/60 hover:!text-[rgb(var(--accent-words-c))]',
  },
  subtle: {
    type: 'text',
    className:
      '!text-ink-2 hover:!text-ink-1 hover:!bg-ink-1/[0.04]',
  },
  success: {
    type: 'default',
    className:
      '!bg-accent-emerald/10 !border-accent-emerald/40 ' +
      '!text-[color-mix(in_srgb,theme(colors.accent.emerald)_45%,rgb(var(--ink-1-c)))] ' +
      'hover:!bg-accent-emerald/20 hover:!border-accent-emerald/70',
  },
  danger: {
    type: 'default',
    danger: true,
    className:
      '!bg-accent-rose/10 !border-accent-rose/40 ' +
      '!text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] ' +
      'hover:!bg-accent-rose/20 hover:!border-accent-rose/70',
  },
  accent: {
    type: 'default',
    className:
      '!bg-accent-fuchsia/10 !border-accent-fuchsia/40 ' +
      '!text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] ' +
      'hover:!bg-accent-fuchsia/20 hover:!border-accent-fuchsia/70',
  },
  // Accent-tinted surface chip — selected toggles / copy-share actions,
  // as opposed to the solid `primary` fill.
  tonal: {
    type: 'default',
    className:
      '!bg-accent/10 !border-accent/40 !text-[rgb(var(--accent-words-c))] ' +
      'hover:!bg-accent/20 hover:!border-accent/70',
  },
  // Cyan, used for informational toggles (eval display, telemetry).
  info: {
    type: 'default',
    className:
      '!bg-accent-cyan/10 !border-accent-cyan/40 ' +
      '!text-[color-mix(in_srgb,theme(colors.accent.cyan)_45%,rgb(var(--ink-1-c)))] ' +
      'hover:!bg-accent-cyan/20 hover:!border-accent-cyan/70',
  },
}

// antd's icons have names. Beside words that made "bulb Lights out" for a screen
// reader. Without plain words the icon's name may be the only one, so it stays.
const inWords = (c) => typeof c === 'string' ? !!c.trim() : Array.isArray(c) && c.some(inWords)
const beside = (icon, words) => isValidElement(icon) && inWords(words) ? cloneElement(icon, { 'aria-hidden': true }) : icon

// Passes its ref on: tooltips, menus and popovers need the real element.
const Button = forwardRef(function Button({
  variant = 'secondary',
  className = '',
  htmlType,                                       // explicit override allowed
  type,                                           // antd `type` if caller insists
  success = false,                                // emerald flash for 400ms (copy / save)
  pending = false,                                // amber pulse for 200ms (fire / submit)
  icon,
  children,
  ...rest
}, ref) {
  if (variant === 'bare') return <button ref={ref} type={htmlType || 'button'} className={className} {...rest}>{children}</button>
  const v = VARIANTS[variant] || VARIANTS.secondary
  // Caller-supplied `type` wins over the variant default — covers the
  // rare case where someone wants `variant="primary"` chrome but a
  // different antd semantic type underneath.
  const antType = type ?? v.type
  // antd can leave its hidden spinner, named "loading", behind after a quick
  // answer. The words on the button stay its name, aria-busy says the rest.
  const named = rest.loading !== undefined && typeof children === 'string'
  // Caller-supplied `htmlType` wins over our hard-default of "button".
  // Real submit buttons stay opt-in: <Button htmlType="submit"/>.
  // `sid-btn` is a marker class — see the "Button + label
  // visibility" block in src/styles/luxe.css. It flips
  // `white-space: nowrap` off so long labels wrap to two lines
  // instead of ellipsing under a sibling element on mobile.
  //
  // `success` / `pending` map onto the data-success / data-pending
  // attributes that luxe.css watches. Callers pass a stateful boolean
  // that flips true briefly and back to false via setTimeout, e.g.:
  //   const [flash, setFlash] = useState(false)
  //   onClick={() => { copy(); setFlash(true); setTimeout(() => setFlash(false), 400) }}
  //   <Button success={flash}>Copy</Button>
  return (
    <AntButton
      ref={ref}
      type={antType}
      danger={v.danger}
      ghost={v.ghost}
      htmlType={htmlType ?? 'button'}
      data-success={success ? 'true' : undefined}
      data-pending={pending ? 'true' : undefined}
      aria-label={named ? children : undefined}
      aria-busy={rest.loading ? true : undefined}
      className={`sid-btn ${v.className || ''} ${className}`.trim()}
      icon={beside(icon, children)}
      {...rest}
    >
      {children}
    </AntButton>
  )
})

// Re-export antd's Button.Group under a stable name so consumers who
// want a button group don't have to dip into antd directly.
Button.Group = AntButton.Group

export default Button
