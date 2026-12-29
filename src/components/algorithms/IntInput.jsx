// IntInput — a whole number between min and max: a slider to try values
// quickly, with the number itself beside it to type one in.
//
// `precision={0}` rounds on blur, but while typing antd still reports 5.5
// (which breaks array sizes) and reports a cleared field as null. Both are
// ignored here, so the page keeps its last valid value until the next one.

import { InputNumber } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { Button, Slider } from '../ui'
import { useFieldName } from './layout'

export default function IntInput({ value, min, max, onChange }) {
  const name = useFieldName()
  const pass = (v) => { if (Number.isInteger(v)) onChange(v) }
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <Slider accent="amber" min={min} max={max} step={1} value={value} onChange={pass} tooltip={{ open: false }} ariaLabelForHandle={name} />
      </div>
      <InputNumber precision={0} controls={false} min={min} max={max} value={value} onChange={pass} aria-label={name} className="!w-[64px] shrink-0 [&_input]:!text-center" />
    </div>
  )
}

// The seed behind a random example: the same number always gives the same one.
export function SeedInput({ value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <Button className="!min-h-[44px] flex-1" icon={<ReloadOutlined />} onClick={() => onChange(1 + Math.floor(Math.random() * 9998))}>New example</Button>
      <InputNumber
        precision={0} controls={false} min={0} max={9999} value={value} prefix={<span className="text-sm text-ink-2">No.</span>}
        onChange={(v) => { if (Number.isInteger(v)) onChange(v) }} aria-label="Number of the example" className="!w-[104px] shrink-0"
      />
    </div>
  )
}
