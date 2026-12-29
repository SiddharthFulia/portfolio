// Cards, coins, currencies and banks.
import { useEffect, useState } from 'react'
import { ArrowDownUp } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Roll } from '../../redesign/motion'
import { hrefFor } from '../tools'
import { OutsidePicture } from '../../ui'
import { Initials } from '../pictures'
import { country, day, dollars, ending, inside, many, num, shortDay } from '../say'
import { B, Bar, Country, Fact, Flag, Facts, Lead, Note, Out, Part, Rows } from './parts'

const proper = (s = '') => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase()) : s)

export function CardReport({ data: d }) {
  const brand = d.Scheme === 'VISA' ? 'Visa' : proper(d.Scheme)
  const type = (d.Type || '').toLowerCase()
  const bank = proper(typeof d.Issuer === 'string' ? d.Issuer : d.Issuer?.Name || '')
  const code = d.Country?.A2
  return (
    <>
      <Lead>{/^[aeiou]/i.test(brand) ? 'An' : 'A'} <B>{[brand, type].filter(Boolean).join(' ')} card</B>{bank && <> from <B>{code ? bank : ending(bank)}</B></>}{code && <> in <B>{inside(code)}</B></>}.</Lead>
      <div className="grid items-center gap-x-12 gap-y-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div data-theme="dark" className="osint-card" aria-hidden>
        <p className="flex items-start justify-between gap-4 text-lg font-semibold leading-tight text-ink-1"><span className="min-w-0 break-words">{bank || 'Bank not known'}</span><Flag code={code} className="aspect-[4/3] w-9 shrink-0 rounded" /></p>
        <span className="osint-chip" />
        <p className="font-mono whitespace-nowrap text-[clamp(1.05rem,5vw,1.5rem)] tabular-nums tracking-[0.04em] text-ink-1">{d.BIN.slice(0, 4)} {d.BIN.slice(4).padEnd(4, '•')} •••• ••••</p>
        <p className="flex items-end justify-between gap-4 text-body text-ink-2"><span className="capitalize">{[type, d.CardTier && d.CardTier !== d.Type && d.CardTier.toLowerCase()].filter(Boolean).join(', ')}</span><span className="text-2xl font-bold italic leading-none text-ink-1">{brand}</span></p>
      </div>
      <Facts one>
        <Fact label="Network">{brand}</Fact>
        <Fact label="Kind"><span className="capitalize">{type}</span></Fact>
        <Fact label="Product">{d.CardTier && proper(d.CardTier)}</Fact>
        <Fact label="Bank" to={bank && hrefFor('wikipedia', { query: bank })}>{bank}</Fact>
        <Fact label="Country">{code && <Country code={code} name={country(code)} />}</Fact>
      </Facts>
      </div>
      <Note>The first digits only name the bank. Nobody can find the owner or the balance with them.</Note>
    </>
  )
}

/* Up to the right, down to the left, all on one scale. */
function Moves({ list }) {
  const most = Math.max(...list.map(([, v]) => Math.abs(v)), 1)
  return (
    <ul className="space-y-1">
      {list.map(([label, v]) => (
        <li key={label} className="grid min-h-10 grid-cols-[5.5rem_minmax(0,1fr)_5rem] items-center gap-3 text-body sm:grid-cols-[7rem_minmax(0,1fr)_6rem]">
          <span className="text-ink-2">{label}</span>
          <span aria-hidden className="relative h-3">
            <span className="absolute inset-y-[-6px] left-1/2 w-px bg-line-strong" />
            <span data-grow="x" className="absolute inset-y-0 rounded-full" style={{ [v < 0 ? 'right' : 'left']: '50%', width: `${Math.max(0.8, (Math.abs(v) / most) * 50)}%`, background: v < 0 ? 'var(--rose)' : 'var(--cat-game)', transformOrigin: v < 0 ? '100% 50%' : '0 50%' }} />
          </span>
          <span className="text-right font-medium tabular-nums text-ink-1">{v > 0 ? '+' : v < 0 ? '−' : ''}{num(Math.abs(v), 1)}%</span>
        </li>
      ))}
    </ul>
  )
}

export function CoinReport({ data: d }) {
  const m = d.market_data || {}
  const usd = (k) => m[k]?.usd
  const up = m.price_change_percentage_24h
  const moves = [['One hour', m.price_change_percentage_1h_in_currency?.usd], ['One day', up], ['One week', m.price_change_percentage_7d], ['One month', m.price_change_percentage_30d], ['One year', m.price_change_percentage_1y]].filter(([, v]) => v != null)
  const [low, high, price] = [usd('low_24h'), usd('high_24h'), usd('current_price')]
  const about = (d.description?.en || '').replace(/<[^>]+>/g, '').split(/\n/)[0]
  return (
    <>
      <Lead
        verdict={up == null ? null : `${up < 0 ? 'Down' : 'Up'} ${num(Math.abs(up), 1)}% since yesterday`} tone={up < 0 ? 'bad' : 'good'}
        picture={<OutsidePicture src={d.image?.large} fallback={<Initials name={d.symbol?.toUpperCase() || d.name} />} className="h-16 w-16 shrink-0 rounded-full object-cover sm:h-20 sm:w-20" />}
      >
        One <B>{d.name}</B> costs <B><Roll value={dollars(price) || 'nothing yet'} /></B>.
      </Lead>
      {high > low && (
        <div>
          <div className="relative h-3 rounded-full bg-[linear-gradient(90deg,var(--rose),var(--cat-ai),var(--cat-game))]">
            <span data-pop className="absolute top-1/2 h-7 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-1 shadow-[0_0_0_4px_rgb(var(--surface-1-c))]" style={{ left: `${Math.min(100, Math.max(0, ((price - low) / (high - low)) * 100))}%` }} />
          </div>
          <div className="mt-4 flex justify-between gap-4 text-sm text-ink-2"><p><span className="block text-body font-medium tabular-nums text-ink-1">{dollars(low)}</span>lowest today</p><p className="text-right"><span className="block text-body font-medium tabular-nums text-ink-1">{dollars(high)}</span>highest today</p></div>
        </div>
      )}
      {moves.length > 1 && <Part title="How it moved"><Moves list={moves} /></Part>}
      <Facts>
        <Fact label="All of them">{dollars(usd('market_cap'))}</Fact>
        <Fact label="Traded today">{dollars(usd('total_volume'))}</Fact>
        <Fact label="Place by value">{d.market_cap_rank && `No. ${d.market_cap_rank}`}</Fact>
        <Fact label="Highest ever">{usd('ath') && `${dollars(usd('ath'))} on ${shortDay(m.ath_date?.usd)}`}</Fact>
        <Fact label="In circulation">{m.circulating_supply && `${num(m.circulating_supply)}${m.max_supply ? ` of ${num(m.max_supply)}` : ''}`}</Fact>
        <Fact label="Began">{d.genesis_date && day(d.genesis_date)}</Fact>
        <Fact label="Website" out={d.links?.homepage?.[0]}>{d.links?.homepage?.[0]?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</Fact>
      </Facts>
      {about && <Part title={`About ${d.name}`}><p className="max-w-3xl text-pretty text-body leading-relaxed text-ink-2">{about}</p></Part>}
    </>
  )
}

const money = (code) => { try { return new Intl.DisplayNames(['en'], { type: 'currency' }).of(code) } catch { return code } }
const rate = (v) => num(v, v < 0.01 ? 6 : v < 10 ? 4 : 2)

export function MoneyReport({ data: d, inputs, brief }) {
  const go = useNavigate()
  const [typed, setTyped] = useState(null)
  // The amount goes into the address, so a copied link and the next currency keep it.
  useEffect(() => {
    if (typed == null || brief) return undefined
    const t = setTimeout(() => go(hrefFor('exchangerate', { ...inputs, amount: typed === '1' ? '' : typed }), { replace: true }), 500)
    return () => clearTimeout(t)
  }, [typed]) // eslint-disable-line react-hooks/exhaustive-deps
  const text = typed ?? inputs.amount ?? '1'
  const amount = Number(String(text).replace(',', '.')) || 0
  const list = Object.entries(d.rates)
  const [code, value] = list[0]
  const field = (
    <label className="block max-w-xs">
      <span className="mb-2 block text-sm font-medium text-ink-2">Amount in {money(d.base)}</span>
      <input inputMode="decimal" value={text} onChange={(e) => setTyped(e.target.value.replace(/[^\d.,]/g, ''))} className="osint-input tabular-nums" />
    </label>
  )
  if (list.length > 1) {
    return (
      <>
        <Lead><B>{num(amount, 2)} {d.base}</B> in <B>{list.length} currencies</B>.</Lead>
        {field}
        <Rows
          list={list} unit={['currency', 'currencies']} step={30}
          render={([c, v]) => <li key={c}><Link to={hrefFor('exchangerate', { base: d.base, target: c, ...(amount !== 1 && { amount: text }) })} className="group flex min-h-14 items-center gap-4 py-3 text-body"><span className="w-12 font-semibold text-ink-1">{c}</span><span className="min-w-0 flex-1 truncate text-ink-2 transition-colors group-hover:text-ink-1">{money(c)}</span><span className="font-medium tabular-nums text-ink-1">{rate(v * amount)}</span></Link></li>}
        />
        <Note>Rates of {day(d.date)}. The European Central Bank sets them once a day, banks and card firms add their own margin.</Note>
      </>
    )
  }
  return (
    <>
      <Lead><B>{num(amount, 2)} {d.base}</B> {amount === 1 ? 'is' : 'are'} <B>{rate(value * amount)} {code}</B>.</Lead>
      <div className="flex flex-wrap items-end gap-4">
        {field}
        <Link to={hrefFor('exchangerate', { base: code, target: d.base, ...(amount !== 1 && { amount: text }) })} className="rep-out"><ArrowDownUp aria-hidden size={18} />Turn it round</Link>
      </div>
      <Facts>
        <Fact label={`1 ${d.base}`}>{rate(value)} {code}</Fact>
        <Fact label={`1 ${code}`}>{rate(1 / value)} {d.base}</Fact>
        <Fact label="Rates of">{day(d.date)}</Fact>
        <Fact label="All currencies" to={hrefFor('exchangerate', { base: d.base })}>{d.base} in every one</Fact>
      </Facts>
      <Note>The European Central Bank sets these rates once a day. Banks and card firms add their own margin.</Note>
    </>
  )
}

export function BankReport({ data, inputs, brief }) {
  const list = data.data.map((r) => r.data || r).sort((a, b) => (b.ACTIVE || 0) - (a.ACTIVE || 0) || (b.ASSET || 0) - (a.ASSET || 0))
  const all = data.meta?.total ?? list.length
  const open = list.filter((b) => b.ACTIVE).length
  const most = Math.max(...list.map((b) => b.ASSET || 0), 1)
  const asked = [inputs.name && `“${inputs.name}”`, inputs.state && `in ${inputs.state}`].filter(Boolean).join(' ')
  return (
    <>
      <Lead><B>{many(all, 'insured bank')}</B> {all === 1 ? 'matches' : 'match'} {asked || 'your search'}{all > 1 && all <= list.length && <>, <B>{open || 'none'}</B> of them {open === 1 ? 'is' : 'are'} still open</>}.</Lead>
      <Rows
        list={list} brief={brief} unit={['bank', 'banks']}
        render={(b) => (
          <li key={b.CERT} className="py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="text-lg font-semibold leading-snug text-ink-1">{b.NAME}</p>
              <p className="flex items-center gap-2 text-sm font-medium text-ink-1"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: b.ACTIVE ? 'var(--cat-game)' : 'var(--rose)' }} />{b.ACTIVE ? 'Open and insured' : `Closed${b.ENDEFYMD && !b.ENDEFYMD.endsWith('9999') ? ` ${shortDay(b.ENDEFYMD)}` : ''}`}</p>
            </div>
            <p className="mt-1 text-body text-ink-2">{[[b.CITY, b.STNAME].filter(Boolean).join(', '), b.ESTYMD && `since ${b.ESTYMD.slice(-4)}`, b.OFFICES && b.ACTIVE && many(b.OFFICES, 'branch', 'branches'), b.ASSET && `${dollars(b.ASSET * 1000)} in assets`].filter(Boolean).join(' · ')}</p>
            {b.ASSET > 0 && <div className="mt-3 max-w-md"><Bar part={b.ASSET / most} hue="var(--cat-game)" /></div>}
            {b.CERT && <div className="mt-2"><Out href={`https://banks.data.fdic.gov/bankfind-suite/bankfind/details/${b.CERT}`}>Certificate {b.CERT}</Out></div>}
          </li>
        )}
      />
      {all > list.length && <Note>These are the first {list.length}. Add a state or more of the name to find the others.</Note>}
    </>
  )
}
