// What to find out, and which columns the model may look at.
import { useMemo, useState } from 'react'
import { Input, Select } from 'antd'
import { Search } from 'lucide-react'
import { Button } from '../../../components/ui'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { TASKS, taskOf } from './advice.js'
import { KINDS, many, plural } from './facts.js'
import { Spread } from './Table'

const FEW = 18
const usable = (c) => (c.slot ?? 0) >= 0

const Tile = ({ plan, column: c, on, onPress, role = 'radio' }) => (
  <Button variant="bare" role={role} aria-checked={on} className="mlst-tile" onClick={onPress}>
    <b>{c.name}</b><span>{KINDS[c.kind]}{c.missing > 0 && ` · ${many(c.missing)} missing`}</span><Spread table={plan.table} column={c} high={22} />
  </Button>
)
/** A few columns as tiles; many as a field to search in. */
function Pick({ plan, columns, value, onPick }) {
  if (columns.length <= FEW) return <div className="mlst-tiles" role="radiogroup" aria-label="The column to predict">{columns.map((c) => <Tile key={c.at} plan={plan} column={c} on={value === c.at} onPress={() => onPick(c.at)} />)}</div>
  return <Select showSearch size="large" className="mlst-find" value={value} onChange={onPick} aria-label="The column to predict" placeholder="Search a column" optionFilterProp="label" options={columns.map((c) => ({ value: c.at, label: c.name }))} />
}

export default function Question({ plan }) {
  const { table, task, target, guess, facts } = plan, asks = facts.asks, answer = facts.answer, now = taskOf(task)
  const columns = useMemo(() => table.columns.filter(usable), [table])
  const both = asks && answer && (answer.kind === 'class' ? answer.classes?.every((c) => Number.isFinite(Number(c))) : answer.count !== null && answer.count <= 20)
  return (
    <>
      <CategoryRail kind="filter" label="What to find out" value={task} onChange={(id) => plan.ask({ task: id })} options={TASKS.map((t) => ({ key: t.id, label: t.label }))} marks={false} bare />
      <p className="ml-small">{now.say}</p>
      {asks && <>
        <h3 className="text-h3">Which column is the answer?</h3>
        {guess && guess.at === target && <p className="ml-small">Our guess is “{guess.name}”. {guess.why}</p>}
        <Pick plan={plan} columns={columns} value={target} onPick={(at) => plan.ask({ target: at })} />
        {both && <p className="ml-small mlst-both">“{answer.name}” holds {plural(answer.classes?.length ?? answer.count, 'different number')}. {task === 'classification' ? 'Each counts as a kind of its own.' : 'They count as amounts.'}{' '}
          <Button variant="bare" className="ml-link" onClick={() => plan.ask({ task: task === 'classification' ? 'regression' : 'classification' })}>{task === 'classification' ? 'Treat them as amounts' : 'Treat each as a kind'}</Button></p>}
      </>}
      {!asks && answer && <p className="ml-small">“{answer.name}” is kept aside. The model does not see it; afterwards it shows how well the result fits.{' '}
        <Button variant="bare" className="ml-link" onClick={() => plan.ask({ target: null })}>Let the model see it</Button></p>}
    </>
  )
}

const GAPS = [['median', 'Fill with the middle value'], ['mean', 'Fill with the average'], ['most', 'Fill with the most frequent value'], ['drop', 'Leave out these rows']]
const NAMES = [['one-hot', 'A yes or no column for each value'], ['order', 'One column with their numbers']]
const SCALES = [['none', 'Leave them as they are'], ['standard', 'Average 0, spread 1'], ['range', 'Between 0 and 1']]
const Choice = ({ label, say, value, onChange, options }) => <label className="ml-param"><span className="ml-param-name">{label}</span><Select size="large" value={value} onChange={onChange} options={options.map(([v, l]) => ({ value: v, label: l }))} /><small>{say}</small></label>

export function Columns({ plan }) {
  const { table, target, off, facts } = plan, [seek, setSeek] = useState('')
  const all = useMemo(() => table.columns.filter((c) => usable(c) && c.at !== target), [table, target]), found = all.filter((c) => c.name.toLowerCase().includes(seek.trim().toLowerCase())), some = found.slice(0, 60)
  const drawn = all.filter((c) => c.kind !== 'class' && !off.has(c.at)), put = (i) => (name) => plan.put((old) => ({ show: old.show.map((v, k) => (k === i ? name || null : v === name ? null : v)) }))
  const words = all.some((c) => c.kind === 'class' && !off.has(c.at)), unused = table.columns.filter((c) => !usable(c))
  return (
    <>
      <div className="mlst-row">
        {all.length > FEW && <Input size="large" allowClear className="mlst-find" prefix={<Search size={17} aria-hidden />} value={seek} onChange={(e) => setSeek(e.target.value)} placeholder={`Search ${many(all.length)} columns`} aria-label="Search the columns" />}
        <Button className="!min-h-[44px]" onClick={() => plan.use(found.map((c) => c.at), true)}>{seek ? 'Use these' : 'Use all'}</Button>
        <Button className="!min-h-[44px]" onClick={() => plan.use(found.map((c) => c.at), false)}>{seek ? 'Leave these out' : 'Use none'}</Button>
        <p className="ml-small" aria-live="polite">{facts.used.length ? `The model sees ${plural(facts.used.length, 'column')}.` : 'Choose at least one column.'}</p>
      </div>
      <div className="mlst-tiles" role="group" aria-label="Columns the model may look at">{some.map((c) => <Tile key={c.at} plan={plan} column={c} role="checkbox" on={!off.has(c.at)} onPress={() => plan.use(c.at, off.has(c.at))} />)}</div>
      {found.length > some.length && <p className="ml-small">The first {some.length} of {many(found.length)}. Search to see the others.</p>}
      {unused.length > 0 && <p className="ml-small">Not for a model: {unused.slice(0, 6).map((c) => `“${c.name}” (${KINDS[c.kind].toLowerCase()})`).join(', ')}{unused.length > 6 && ` and ${unused.length - 6} more`}.</p>}
      <div className="mlst-choices">
        {facts.gaps > 0 && <Choice label="Missing values" say={`${plural(facts.gaps, 'value')} ${facts.gaps === 1 ? 'is' : 'are'} missing in these columns.`} value={plan.missing} onChange={(missing) => plan.put({ missing })} options={GAPS} />}
        {words && <Choice label="Categories" say="A model only takes numbers, so words become columns of 0 and 1." value={plan.encode} onChange={(encode) => plan.put({ encode })} options={NAMES} />}
        <Choice label="Size of the numbers" say="Models that need it do this by themselves." value={plan.scale} onChange={(scale) => plan.put({ scale })} options={SCALES} />
        {drawn.length > 2 && ['To the right in the picture', 'Upwards in the picture'].map((label, i) => <Choice key={label} label={label} say="The picture of the training has room for two columns. The model sees all." value={plan.show[i] ?? ''} onChange={put(i)} options={[['', 'Chosen for you'], ...drawn.slice(0, 300).map((c) => [c.name, c.name])]} />)}
      </div>
    </>
  )
}
