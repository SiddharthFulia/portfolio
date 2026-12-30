// АЗ-5, the emergency shutdown button: a red cap in a striped collar. It sits
// on the dark control desk in both themes.
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '../ui'

// Twelve stripes. A conic gradient looks the same, but the graphics card needs
// a tenth of a second to get ready for it, in the middle of the first scroll.
const STRIPES = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='25' fill='none' stroke='#f2b32e' stroke-width='50' pathLength='24' stroke-dasharray='1' transform='rotate(-90 50 50)'/></svg>")}")`

export default function ScramButton({ onFire, disabled, fired }) {
  const reduce = useReducedMotion()
  return (
    <div
      className='relative shrink-0 rounded-full p-2'
      style={{
        background: `#17151b ${STRIPES} center / 100% 100%`,
        boxShadow: 'inset 0 0 0 1px rgb(0 0 0 / 0.5), 0 10px 24px -8px rgb(0 0 0 / 0.8)',
      }}
    >
      <div className='rounded-full bg-[#0c0b10] p-1.5'>
        <motion.div
          className='rounded-full'
          whileTap={reduce || disabled ? undefined : { scale: 0.94, y: 2 }}
          animate={fired && !reduce ? { scale: [1, 0.92, 1] } : { scale: 1 }}
          transition={{ duration: 0.25 }}
          style={{
            background: 'radial-gradient(circle at 50% 26%, #ff7488, #e11d3f 45%, #97102a)',
            boxShadow: 'inset 0 -7px 12px rgb(0 0 0 / 0.4), inset 0 3px 5px rgb(255 255 255 / 0.35), 0 0 34px rgb(244 63 94 / 0.45)',
          }}
        >
          <Button
            variant='bare'
            title='Drops all 211 control rods at once'
            aria-label='AZ-5, emergency shutdown: drop all control rods'
            onClick={onFire}
            disabled={disabled}
            className='flex h-[84px] w-[84px] flex-col items-center justify-center rounded-full leading-none text-white disabled:opacity-60'
          >
            <span className='text-xl font-bold tracking-wide'>АЗ-5</span>
            <span className='mt-1.5 text-xs font-medium'>Scram</span>
          </Button>
        </motion.div>
      </div>
    </div>
  )
}
