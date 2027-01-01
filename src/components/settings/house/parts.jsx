// Small parts of the house that every tab of the settings can use.
//
//   <Box title="Workers" note="…" tools={…}>      a panel with a quiet head. A <Table> in it reaches from edge to edge;
//                                                 anything else goes into <Pad>
//   <Mark tone="good">Running</Mark>              a state: good, now, bad, or open for what is off or not known
//   <When at="2027-01-02T10:00:00Z" />            '4 min ago', the exact time on hover
//   <Figures of={[{ name, value, unit, note, part, tone }]} />   a few large numbers; part: 0 to 1, a thin meter below
//   <Bars of={[{ key, name, value, say, mark }]} />              name, number and a bar against the largest
//   <Find label="Find a table" value={q} onChange={setQ} />      a search field
//   <Tools>…</Tools>                              a search, filters and buttons in a row that breaks on a phone
import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { exact, lately, timeOf } from './moment'
import { number } from './say'
import './house.css'
import './parts.css'

export function Box({ title, note, tools, label, className = '', children }) {
  return (
    <section aria-label={label ?? (typeof title === 'string' ? title : undefined)} className={`hs-panel pt-box ${className}`}>
      {(title || tools) && <div className="pt-top"><div><h3>{title}</h3>{note && <p>{note}</p>}</div>{tools && <div className="pt-do">{tools}</div>}</div>}
      {children}
    </section>
  )
}
export const Pad = ({ className = '', children }) => <div className={`pt-pad ${className}`}>{children}</div>
export const Tools = ({ className = '', children }) => <div className={`pt-tools ${className}`}>{children}</div>

export const Mark = ({ tone = 'open', title, children }) => <span className="pt-mark" data-tone={tone} title={title}><i aria-hidden />{children}</span>

export function When({ at, none = 'never' }) {
  const d = timeOf(at)
  return d ? <time dateTime={d.toISOString()} title={exact(at)}>{lately(at)}</time> : <span className="pt-quiet">{none}</span>
}

/** part: 0 to 1. Without words of its own: the number beside it says the same. */
export const Meter = ({ part = 0, tone }) => <span aria-hidden className="pt-meter" data-tone={tone}><i style={{ '--part': Math.min(1, Math.max(0, part)) || 0 }} /></span>

export const Figures = ({ of, className = '' }) => (
  <dl className={`pt-figures ${className}`} style={{ '--n': of.length }}>
    {of.map((f) => (
      <div key={f.name} title={f.title}>
        <dt>{f.name}</dt>
        <dd>{f.value}{f.unit && <span> {f.unit}</span>}</dd>
        {f.part != null && <dd className="pt-under"><Meter part={f.part} tone={f.tone} /></dd>}
        {f.note && <dd className="pt-note">{f.note}</dd>}
      </div>
    ))}
  </dl>
)

export function Bars({ of, say = number, label, empty = 'Nothing yet.' }) {
  const most = Math.max(...of.map((b) => b.value), 0)
  if (!of.length) return <p className="pt-none">{empty}</p>
  return (
    <ul className="pt-bars" aria-label={label}>
      {of.map((b) => <li key={b.key ?? b.name}><span>{b.mark ? <Mark tone={b.mark}>{b.name}</Mark> : b.name}</span><b>{b.say ?? say(b.value)}</b><Meter part={most ? b.value / most : 0} /></li>)}
    </ul>
  )
}

export const Find = ({ label, placeholder = label, value, onChange, className = '', ...rest }) => (
  <Input allowClear className={`pt-find ${className}`} prefix={<SearchOutlined aria-hidden />} aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
)
