// <CopyButton> — fancy clipboard button for the Lab export panels.
// Icon morphs copy → check with a brief emerald glow, press feedback
// scales to exactly 0.96, everything stills under prefers-reduced-motion.
// Reusable anywhere: pass `text` (string) or `getText` (lazy getter).

import { useEffect, useRef, useState } from 'react'
import { CopyOutlined, CheckOutlined } from '@ant-design/icons'
import { Button } from '../ui'

const CopyButton = ({
  text,
  getText,
  label = 'Copy',
  copiedLabel = 'Copied',
  failedLabel = 'Copying is blocked here',
  variant = 'tonal',
  className = '',
  onCopied,
  ...rest
}) => {
  const [state, setState] = useState(null) // 'copied', 'failed' or nothing
  const copied = state === 'copied'
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const handleCopy = async () => {
    const value = typeof getText === 'function' ? getText() : text
    if (!value) return
    let done = true
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      // Clipboard API can be unavailable (http / old Safari) — textarea fallback.
      const ta = document.createElement('textarea')
      ta.value = value
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try { done = document.execCommand('copy') } catch { done = false } finally { ta.remove() }
    }
    setState(done ? 'copied' : 'failed')
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setState(null), 1600)
    if (done) onCopied?.(value)
  }

  return (
    <Button
      variant={variant}
      success={copied}
      onClick={handleCopy}
      aria-live='polite'
      className={[
        '!min-h-[48px] !px-5 select-none',
        'transition-[transform,box-shadow,border-color] duration-200 ease-out',
        'active:scale-[0.96]',
        'motion-reduce:transition-none motion-reduce:active:scale-100',
        copied ? '!border-accent-emerald/70 shadow-[0_0_16px_rgba(52,211,153,0.35)]' : '',
        className,
      ].join(' ').trim()}
      icon={
        <span className='relative inline-flex h-[14px] w-[14px] items-center justify-center' aria-hidden>
          <CopyOutlined
            className={`absolute transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
              copied ? 'opacity-0 scale-50 rotate-[-45deg]' : 'opacity-100 scale-100 rotate-0'
            }`}
          />
          <CheckOutlined
            className={`absolute ${variant === 'primary' ? '' : '!text-accent-emerald'} transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
              copied ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 rotate-[45deg]'
            }`}
          />
        </span>
      }
      {...rest}
    >
      {copied ? copiedLabel : state ? failedLabel : label}
    </Button>
  )
}

export default CopyButton
