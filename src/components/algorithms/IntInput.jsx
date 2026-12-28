// IntInput — antd InputNumber that only ever reports whole numbers.
//
// `precision={0}` rounds on blur, but while typing antd still reports 5.5
// (which breaks array sizes) and reports a cleared field as null. Both are
// ignored here, so the page keeps its last valid value until the next one.

import { InputNumber } from 'antd'

export default function IntInput({ onChange, ...rest }) {
  return (
    <InputNumber
      precision={0}
      className='w-full'
      onChange={v => { if (Number.isInteger(v)) onChange(v) }}
      {...rest}
    />
  )
}
