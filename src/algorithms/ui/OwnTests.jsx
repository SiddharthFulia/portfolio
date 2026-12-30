// Fields for an input of one's own: what a solution takes, one field each, read
// by the strict parser of code/values.js. Used for the diagram and for own tests.
import { useId } from 'react'
import { Input } from 'antd'
import { hintOf, parse, problemWith, typed } from '../code/values.js'

export const typedAll = (call, input) => Object.fromEntries(Object.entries(call.takes).map(([k, t]) => [k, typed(t.type, input[k])]))

/** The input behind what stands in the fields, or { wrong: sentence, key }. */
export function readAll(call, texts, drawn) {
  const input = {}
  for (const [key, field] of Object.entries(call.takes)) {
    try { input[key] = parse(field.type, texts[key] ?? '', field.label) } catch (e) { return { wrong: e.message, key } }
  }
  const wrong = problemWith(call, input, drawn)
  return wrong ? { wrong, key: Object.keys(call.takes).find((k) => wrong.startsWith(call.takes[k].label)) } : { input }
}

const verbsOf = (call) => Object.entries(call.does ?? {}).map(([v, { takes = {} }]) => [v, ...Object.keys(takes).map((k) => `<${k}>`)].join(' ')).join(', ')

export default function Fields({ problem, texts, onChange, wrong, onEnter, children }) {
  const id = useId()
  const { call, examples } = problem
  return (
    <form className="alg-fields" onSubmit={(e) => { e.preventDefault(); onEnter?.() }}>
      {Object.entries(call.takes).map(([key, field]) => {
        const hint = field.type === 'calls' ? `Use ${verbsOf(call)}, with commas between them.` : hintOf(field.type, examples.map((e) => e.in[key])), bad = wrong?.key === key
        return (
          <div key={key} className="alg-field" data-small={/^(int|long|double|char|bool)$/.test(field.type) || undefined}>
            <label htmlFor={`${id}${key}`}>{field.label}</label>
            <Input
              id={`${id}${key}`} size="large" value={texts[key] ?? ''} maxLength={20001} spellCheck={false} autoComplete="off" autoCapitalize="off"
              status={bad ? 'error' : undefined} aria-invalid={bad || undefined} aria-describedby={bad ? `${id}wrong` : hint ? `${id}${key}hint` : undefined}
              onChange={(e) => onChange({ ...texts, [key]: e.target.value })} className="!min-h-[48px] !rounded-xl font-mono !text-base"
            />
            {hint && <p id={`${id}${key}hint`} className="alg-hint">{hint}</p>}
          </div>
        )
      })}
      {children}
      {wrong && <p id={`${id}wrong`} role="alert" className="alg-wrong">{wrong.wrong}</p>}
    </form>
  )
}
