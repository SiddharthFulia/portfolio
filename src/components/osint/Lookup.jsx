// One lookup: what it needs, its report, and where to go on from there.
import { useEffect, useId, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Braces, Check, Link2, RotateCw, Shuffle } from 'lucide-react'
import { Button } from '../ui'
import SplitHeading from '../redesign/motion/SplitHeading'
import { TopRow } from '../science/ModuleShell'
import Answer, { useAnswer } from './Answer'
import { TOOLS, cleaned, hrefFor, mistakes, toolOf } from './tools'
import { readClue } from './clue'
import { country } from './say'

/* What the same thing in your hand can also be asked. */
const textOf = (tool, i) => (tool.id === 'github-repo' ? `${i.owner}/${i.repo}` : tool.id === 'open-meteo' ? `${i.lat}, ${i.lng}`
  : tool.id === 'bgpview' || tool.id === 'peeringdb' ? `AS${i.asn}` : tool.id === 'urlscan' ? (i.query || '').replace(/^(page\.)?\w+:"?([^"\s]+)"?$/, '$2')
    : i[tool.fields.find((f) => f.path)?.key] || i.name || '')
export function goOn(tool, inputs) {
  const clue = readClue(textOf(tool, inputs))
  // A name goes to the other two name services. A word goes where words are explained,
  // and to the map from the lookups that are about places or articles.
  const words = ['wikipedia', 'wikidata', ...(['wikipedia', 'wikidata', 'waqi', 'nominatim'].includes(tool.id) ? ['nominatim'] : [])]
  const names = tool.names && inputs.name ? TOOLS.filter((t) => t.names).map((t) => ({ id: t.id, inputs })) : []
  const fits = [...names, ...(clue?.fits || []).filter((f) => !names.some((n) => n.id === f.id) && (clue.kind !== 'text' || words.includes(f.id)))].filter((f) => f.id !== tool.id)
  const near = TOOLS.filter((t) => t.cat === tool.cat && t.id !== tool.id && !fits.some((f) => f.id === t.id)).map((t) => ({ id: t.id, inputs: {} }))
  return { fits, near }
}

function Fields({ tool, inputs, onRun, busy }) {
  const base = useId()
  const [values, setValues] = useState(inputs)
  const [wrong, setWrong] = useState({})
  const set = (key, v) => { setValues((s) => ({ ...s, [key]: v })); setWrong((w) => ({ ...w, [key]: undefined })) }
  const submit = (e) => {
    e.preventDefault()
    const clean = cleaned(tool, values)
    const bad = mistakes(tool, clean)
    setWrong(bad)
    const first = Object.keys(bad)[0]
    if (first) { document.getElementById(`${base}${first}`)?.focus(); return }
    setValues(clean)
    onRun(clean)
  }
  const { fields } = tool
  if (!fields.length) return <Button variant="primary" loading={busy} onClick={() => onRun({})} icon={tool.again ? <Shuffle aria-hidden size={18} /> : <RotateCw aria-hidden size={18} />} className="osint-go">{tool.again || 'Look again'}</Button>
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-x-3 gap-y-5 sm:flex-row sm:flex-wrap sm:items-start">
      {fields.filter((f) => !f.unseen).map((f) => {
        const id = `${base}${f.key}`
        const about = wrong[f.key] || f.hint
        const props = {
          id, className: 'osint-input', value: values[f.key] ?? '', 'aria-invalid': !!wrong[f.key] || undefined, 'aria-describedby': about ? `${id}h` : undefined,
          onChange: (e) => set(f.key, f.digits ? e.target.value.replace(/\D/g, '').slice(0, 8) : e.target.value),
        }
        return (
          <div key={f.key} className={`min-w-0 ${f.wide || fields.length === 1 ? 'sm:min-w-[22rem] sm:flex-[2]' : 'sm:min-w-[9rem] sm:flex-1'}`}>
            <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink-2">{f.label}</label>
            {f.options
              ? <select {...props}>{f.options.map(([v, label, code]) => <option key={v} value={v}>{label ?? country(code)}</option>)}</select>
              : <input {...props} type={f.date ? 'date' : 'text'} inputMode={f.digits ? 'numeric' : f.number ? 'text' : undefined} placeholder={f.placeholder} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />}
            {about && <p id={`${id}h`} role={wrong[f.key] ? 'alert' : undefined} className={`mt-2 text-sm ${wrong[f.key] ? 'font-medium text-ink-1' : 'text-ink-2'}`}>{about}</p>}
          </div>
        )
      })}
      <div className="sm:pt-7"><Button variant="primary" htmlType="submit" loading={busy} className="osint-go">{tool.again || 'Look it up'}</Button></div>
    </form>
  )
}

function CopyLink() {
  const [done, setDone] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(window.location.href); setDone(true); setTimeout(() => setDone(false), 1800) } catch { /* the address bar has it too */ } }
  return <Button variant="subtle" onClick={copy} icon={done ? <Check aria-hidden size={18} /> : <Link2 aria-hidden size={18} />} className="!-mr-3 !min-h-[44px] !rounded-full !px-3 !text-body">{done ? 'Copied' : 'Copy link'}</Button>
}

function Raw({ data }) {
  const [open, setOpen] = useState(false)
  const text = useMemo(() => (open ? JSON.stringify(data, null, 2) : ''), [open, data])
  return (
    <>
      <Button variant="subtle" aria-expanded={open} onClick={() => setOpen(!open)} icon={<Braces aria-hidden size={18} />} className="!-ml-3 !min-h-[44px] !px-3 !text-body">{open ? 'Hide the raw answer' : 'The raw answer'}</Button>
      {open && <pre data-lenis-prevent tabIndex={0} aria-label="Raw answer" className="mo-unfold mt-3 max-h-[28rem] w-full overflow-auto rounded-2xl bg-bg p-5 font-mono text-[13px] leading-relaxed text-ink-2">{text.length > 60000 ? `${text.slice(0, 60000)}\n…` : text}</pre>}
    </>
  )
}

const Next = ({ id, inputs }) => {
  const t = toolOf(id)
  return (
    <li>
      <Link to={hrefFor(id, inputs)} className="group flex min-h-[60px] items-center gap-4 py-2.5" style={{ '--hue': t.hue }}>
        <t.icon aria-hidden size={22} strokeWidth={1.75} className="shrink-0" style={{ color: 'var(--hue-text)' }} />
        <span className="min-w-0 flex-1"><span className="block text-body font-medium text-ink-1">{t.title}</span></span>
        <ArrowRight aria-hidden size={18} className="shrink-0 text-ink-2 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
      </Link>
    </li>
  )
}

export default function Lookup({ tool, inputs, asked, missing, onDone }) {
  const go = useNavigate()
  // The name services answer ten times a day: an example is not worth one of them.
  const on = !missing && (asked || !tool.names)
  const [state, ask] = useAnswer(tool, inputs, { on })
  const { fits, near } = useMemo(() => goOn(tool, inputs), [tool, inputs])
  const alternatives = [...(tool.or || []).map((id) => fits.find((f) => f.id === id)).filter(Boolean)]
  useEffect(() => { if (state.is === 'done' && (asked || !tool.fields.length)) onDone(tool.id, inputs) }, [state.is, state.key]) // eslint-disable-line react-hooks/exhaustive-deps

  const run = (next) => {
    if (JSON.stringify(next) === JSON.stringify(inputs) && on) ask(true)
    else go(hrefFor(tool.id, next))
  }
  const onward = [...fits.slice(0, 4), ...near].slice(0, 6)
  return (
    <div className="space-y-10 sm:space-y-12" style={{ '--hue': tool.hue }}>
      <header>
        <TopRow to="/osint" back="All lookups"><CopyLink /></TopRow>
        <SplitHeading as="h1" text={tool.head} className="text-balance text-[length:var(--fs-h1)] font-semibold leading-none tracking-[-0.035em] text-ink-1" />
        <p className="mt-4 max-w-2xl text-pretty text-[17px] leading-relaxed text-ink-2">{tool.desc}</p>
      </header>
      <Fields key={JSON.stringify(inputs)} tool={tool} inputs={inputs} onRun={run} busy={state.is === 'wait' || state.busy} />
      <div className={`grid gap-x-12 gap-y-12 ${onward.length ? 'lg:grid-cols-[minmax(0,1fr)_17rem]' : ''}`}>
        <section aria-label="Report" className="min-w-0">
          <div className="osint-sheet p-5 sm:p-9">
            {missing ? (
              <><h2 className="text-2xl font-semibold text-ink-1">Not running at the moment</h2><p className="mt-3 text-body text-ink-2">Our server does not offer this lookup right now. The others work.</p></>
            ) : state.is === 'idle' ? (
              <><h2 className="text-balance text-[clamp(1.5rem,1.1rem+1.6vw,2.25rem)] font-medium leading-[1.16] tracking-[-0.02em] text-ink-1">Type a first name and press the button.</h2><p className="mt-4 max-w-xl text-pretty text-[17px] leading-relaxed text-ink-2">{tool.by[0]} looks up about ten names a day, so it is only asked when you want to know. A name you have looked up once stays on this device.</p></>
            ) : <Answer state={state} ask={ask} tool={tool} inputs={inputs} others={alternatives} />}
          </div>
          {tool.by && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6">
              <p className="text-sm text-ink-2">Source: <a href={tool.by[1]} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1 font-medium text-ink-1 underline decoration-line-strong underline-offset-4 hover:decoration-current">{tool.by[0]}<ArrowUpRight aria-hidden size={14} /></a></p>
              {state.is === 'done' && <Raw key={state.answer.at} data={state.answer.data} />}
            </div>
          )}
        </section>
        {onward.length > 0 && (
          <nav aria-label="Go on from here" className="min-w-0">
            <h2 className="mb-2 text-xl font-semibold tracking-tight text-ink-1">{fits.length ? 'Go on from here' : 'More like this'}</h2>
            <ul className="rep-rows">{onward.map((f) => <Next key={f.id} {...f} />)}</ul>
          </nav>
        )}
      </div>
    </div>
  )
}
