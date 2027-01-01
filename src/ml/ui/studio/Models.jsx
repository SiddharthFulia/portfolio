// The model: the fitting ones first, each with one sentence why; all others behind a search, and who can't take these data says so.
import { useState } from 'react'
import { Input, Select } from 'antd'
import { ArrowUpRight, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { familyOf } from '../../families.js'
import Level from '../parts/Level'
import Param from '../parts/Param'
import { rowsFor } from './advice.js'
import { many, plural } from './facts.js'
import Finder from './Finder'

export const settingsOf = (model, way) => (model?.params ?? []).filter((p) => !p.ways || p.ways.includes(way))

const Card = ({ of: { model, why }, on, onPress }) => (
  <Button variant="bare" role="radio" aria-checked={on} className="mlst-model" onClick={onPress}>
    <b>{model.title}</b><span>{why}</span><Level level={model.level} />
  </Button>
)
const Row = ({ of: { model, why }, on, off, onPress }) => (
  <Button variant="bare" role="radio" aria-checked={on} aria-disabled={off || undefined} className="mlst-modelrow" style={{ '--hue': `var(--ml-${familyOf(model.slug, model.family).tone})` }} onClick={off ? undefined : onPress}>
    <i className="ml-dot" aria-hidden /><b>{model.title}</b><span>{why}</span>
  </Button>
)

export default function Models({ plan }) {
  const { advice, slug, model, entry, way, params, facts } = plan, [seek, setSeek] = useState(''), [all, setAll] = useState(false), [finder, setFinder] = useState(false)
  const word = seek.trim().toLowerCase(), hit = ({ model: m }) => !word || [m.title, ...m.also, m.family, m.about].join(' ').toLowerCase().includes(word)
  const pressed = entry && !advice.first.some((a) => a.model.slug === slug) ? advice.more.find((a) => a.model.slug === slug) : null
  const more = advice.more.filter((a) => !a.part && hit(a)), some = advice.more.filter((a) => a.part && hit(a)), not = advice.not.filter(hit), settings = settingsOf(model, way), rows = rowsFor(entry, facts.n)
  return (
    <>
      <div className="mlst-models" role="radiogroup" aria-label={`Models that suit ${facts.only ? 'these pictures' : 'this table'}`}>
        {(pressed ? [pressed, ...advice.first.slice(0, 3)] : advice.first).map((a) => <Card key={a.model.slug} of={a} on={a.model.slug === slug} onPress={() => plan.choose(a.model.slug)} />)}
      </div>
      {!advice.first.length && <p className="ml-small">No model here suits this question yet. Choose another one, or use more columns.</p>}

      {!facts.only && <div>
        <Button className="!min-h-[44px]" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer models' : `All ${advice.first.length + advice.more.length + advice.not.length} models`}</Button>
        {all && (
          <div className="mlst-others">
            <Input size="large" allowClear prefix={<Search size={17} aria-hidden />} value={seek} onChange={(e) => setSeek(e.target.value)} placeholder="Search models" aria-label="Search models" />
            <div className="ml-well mlst-list" role="radiogroup" aria-label="All models" tabIndex={-1}>
              {[...advice.first.filter(hit), ...more].map((a) => <Row key={a.model.slug} of={a} on={a.model.slug === slug} onPress={() => plan.choose(a.model.slug)} />)}
              {some.length > 0 && <h3 className="ml-small">These learn from the {many(facts.n)} rows you see, not from all</h3>}
              {some.map((a) => <Row key={a.model.slug} of={a} on={a.model.slug === slug} onPress={() => plan.choose(a.model.slug)} />)}
              {not.length > 0 && <h3 className="ml-small">These can’t take your table</h3>}
              {not.map((a) => <Row key={a.model.slug} of={a} off />)}
              {!more.length && !some.length && !not.length && !advice.first.some(hit) && <p className="ml-small">Nothing with “{seek}”. Try “tree” or “network”.</p>}
            </div>
          </div>
        )}
      </div>}

      {model && (
        <div className="mlst-settings">
          <header>
            <h3 className="text-h3">{entry.title}</h3>
            <Link className="ml-link ml-small" to={`/ml/${slug}`}>How it works <ArrowUpRight size={14} aria-hidden /></Link>
          </header>
          {facts.large && <p className="ml-small">{entry.stream ? `It learns from all rows, ${facts.large.about ? 'about ' : ''}${many(facts.rows)} of them, piece by piece.` : `It learns from the ${many(Math.min(rows, facts.n))} rows you see. To learn from all of them, take one of the models at the top.`}</p>}
          {rows < facts.n && !facts.large && <p className="ml-small">It learns from {many(rows)} of your {many(facts.n)} rows, drawn by chance. More would take too long.</p>}
          {facts.only && settings.length > 0 && <p className="ml-small">It begins with settings that suit {many(facts.n)} pictures. <Button variant="bare" className={`ml-link${plan.moved ? '' : ' invisible'}`} onClick={() => plan.put({ settings: null })}>Set back</Button></p>}
          {model.ways?.length > 1 && (
            <div className="mlst-ways">
              <span className="ml-param-name">Way to train</span>
              {model.ways.length > 4
                ? <Select size="large" aria-label="Way to train" value={way} onChange={(v) => plan.put({ way: v })} options={model.ways.map((w) => ({ value: w.id, label: w.label }))} />
                : <CategoryRail kind="filter" label="Way to train" value={way} onChange={(v) => plan.put({ way: v })} options={model.ways.map((w) => ({ key: w.id, label: w.label }))} marks={false} bare small />}
              <p className="ml-small">{model.ways.find((w) => w.id === way)?.say}</p>
            </div>
          )}
          {settings.length > 0 && <>
            <div className="mlst-params">{settings.map((p) => <Param key={p.id} of={p} value={params[p.id]} say onChange={(v) => plan.set({ [p.id]: v })} />)}</div>
            {facts.n >= 30 && !facts.only && <Button icon={<Sparkles size={16} />} className="!min-h-[44px]" aria-expanded={finder} onClick={() => setFinder(!finder)}>{finder ? 'Close the search' : 'Find good settings for me'}</Button>}
            {finder && <Finder key={`${slug}-${way}`} plan={plan} settings={settings} />}
          </>}
          {!settings.length && <p className="ml-small">There is nothing to set. {plural(facts.n, 'row')} are all it needs.</p>}
        </div>
      )}
    </>
  )
}
