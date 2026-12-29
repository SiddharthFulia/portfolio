// ScramButton — the AZ-5 emergency shutdown button as a physical object:
// hazard-striped guard collar, deep red cap, satisfying 0.96 press.
// It only triggers the page's EXISTING scram action (fireAz5) — no new
// simulator behaviour. Lives inside a dark instrument panel, so ink
// tokens resolve to the light-on-dark control-desk palette in both
// site themes. Token colours only (var(--rose), surface/line/ink).
//
// The solid red cap is painted on a wrapper disc; the antd Button (via
// the ui wrapper, variant="danger") sits on top with its translucent
// rose chrome — avoids fighting the wrapper's !important bg utilities.
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '../ui'

export default function ScramButton({ onFire, disabled, fired }) {
  const reduce = useReducedMotion()
  return (
    <div className='flex items-center gap-4'>
      {/* guard collar — hazard stripes from the rose token */}
      <div
        className='relative shrink-0 rounded-full p-[7px]'
        style={{
          background: 'repeating-conic-gradient(var(--rose) 0deg 16deg, var(--surface-2) 16deg 32deg)',
          boxShadow: 'inset 0 0 0 1px var(--line-strong)',
        }}
      >
        <div className='rounded-full p-[5px] bg-surface-1 border border-line-strong'>
          <motion.div
            className='rounded-full'
            whileTap={reduce || disabled ? undefined : { scale: 0.96 }}
            animate={fired && !reduce ? { scale: [1, 0.94, 1] } : { scale: 1 }}
            transition={{ duration: 0.3 }}
            style={{
              background: 'var(--rose)',
              boxShadow:
                'inset 0 -6px 12px rgb(0 0 0 / 0.35), inset 0 3px 6px rgb(255 255 255 / 0.25), 0 0 26px color-mix(in srgb, var(--rose) 45%, transparent)',
            }}
          >
            <Button
              variant='danger'
              shape='circle'
              aria-label='AZ-5 — emergency SCRAM, drop all control rods'
              onClick={onFire}
              disabled={disabled}
              className='!w-[5.25rem] !min-h-[5.25rem] !rounded-full !p-0 disabled:!opacity-70'
            >
              <span className='flex flex-col items-center leading-none text-ink-1'>
                <span className='text-lg font-black tracking-wide'>АЗ-5</span>
                <span className='mt-1 text-[8px] font-mono tracking-[0.2em]'>SCRAM</span>
              </span>
            </Button>
          </motion.div>
        </div>
      </div>
      <div className='min-w-0'>
        <p className='text-xs font-semibold text-ink-1'>Emergency protection · level 5</p>
        <p className='text-[11px] text-ink-2 leading-snug mt-0.5'>
          Drops all 211 rods at once. On a poisoned, rods-out core the graphite
          tips make the first seconds <span className='text-rose-brand font-semibold'>positive</span>.
        </p>
      </div>
    </div>
  )
}
