import { useEffect, useRef } from 'react'
import { ArrowUpOutlined } from '@ant-design/icons'
import { Button } from '../ui'

// The line a 3D scene or model is asked for in. It grows with the text; Enter
// sends, Shift+Enter starts a new line. `children` stand left of the button.
export default function Composer({ id, label, value, onChange, onSend, busy, placeholder, action, children }) {
  const field = useRef(null)
  useEffect(() => {
    const el = field.current
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`
  }, [value])
  return (
    <div className="ask">
      <textarea
        ref={field} id={id} rows={1} aria-label={label} value={value} placeholder={placeholder} disabled={busy}
        data-lenis-prevent
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !busy) { e.preventDefault(); onSend() } }}
      />
      <div className="ask-row">
        {children}
        <Button variant="primary" size="large" icon={<ArrowUpOutlined />} loading={busy} disabled={busy || !value.trim()} onClick={() => onSend()}>
          {action}
        </Button>
      </div>
    </div>
  )
}
