// Magic: The Gathering: a hand of seven cards, and a search over all of them.
//
// Data source: Scryfall (via /api/proxy/mtg on sid-be). Two modes:
//   • search — `?q=<query>` returns paginated results, `has_more` flag
//   • random — `?random=true` returns a page of cards from a random year.
// Both answer with up to 175 cards, dealt to the list in parts while scrolling.

import { useState, useEffect, useRef } from 'react'
import { message } from 'antd'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad } from '../ui'
import { Arrive } from '../redesign/motion'
import { Dialog, Notice, SearchField, Stage, StageWait, dialogTitle } from '../science/ModuleShell'
import { fetchMTG } from '../../api/nasa'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { CARD_ART } from './cardArt'
import './explore.css'

// Two-sided cards keep art, mana cost and rules text per face: lift the front.
const withFront = (c) => {
  const [front, back] = c.card_faces || []
  if (!front) return c
  return {
    ...c,
    image_uris: c.image_uris || front.image_uris,
    mana_cost: c.mana_cost || front.mana_cost,
    oracle_text: c.oracle_text || [front, back].filter(Boolean).map(f => `${f.name}: ${f.oracle_text}`).join('\n\n'),
    flavor_text: c.flavor_text || front.flavor_text,
    power: c.power || front.power,
    toughness: c.toughness || front.toughness,
  }
}

/** Rules text with the printed symbols: "{T}: Add {G}." */
const Symbols = ({ text }) => text.split(/(\{[^}]+\})/).map((part, i) => (part[0] === '{' && part.length > 2 ? <Symbol key={i} code={part.slice(1, -1)} /> : part))
function Symbol({ code }) {
  const [gone, setGone] = useState(false)
  if (gone) return <span className="mx-px inline-flex h-[1.35em] min-w-[1.35em] items-center justify-center rounded-full bg-ink-1/15 px-1 text-[0.75em] font-semibold leading-none">{code}</span>
  return <img src={`https://svgs.scryfall.io/card-symbols/${code.replaceAll('/', '')}.svg`} alt={code} onError={() => setGone(true)} width={18} height={18} className="mx-px inline-block h-[1.1em] w-[1.1em] -translate-y-px align-middle" />
}

const FRAMES = { W: '#e9e3c8', U: '#9cc4e4', B: '#a39ca4', R: '#e59c83', G: '#9dc69a' }

/** A card as far as it is known without its picture: name, kind, rules and a landscape of its colour. */
function Plain({ card }) {
  const { color_identity: colours = [] } = card
  const { art } = CARD_ART[colours[0]] || CARD_ART.W
  return (
    <span className="block h-full w-full bg-[#14110f] p-[4.5%] [container-type:size]">
      <span className="flex h-full flex-col gap-[2.5%] overflow-hidden rounded-[3cqw] p-[4.5%] text-left leading-tight text-[#1c1712]" style={{ background: colours.length > 1 ? '#dcc275' : FRAMES[colours[0]] || '#c3c8ce' }}>
        <span className="line-clamp-2 shrink-0 text-[clamp(0.8125rem,7cqw,1.75rem)] font-semibold">{card.name}</span>
        <svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMid slice" className="block w-full shrink-0 rounded-[1.5cqw] [@container_(max-width:11rem)]:h-0 [@container_(max-width:11rem)]:flex-1" style={colours.length ? undefined : { filter: 'grayscale(1)' }} dangerouslySetInnerHTML={{ __html: art }} />
        <span className="line-clamp-2 shrink-0 text-[clamp(0.75rem,5.6cqw,1.375rem)] font-medium">{card.type_line}</span>
        <span className="min-h-0 flex-1 overflow-hidden rounded-[1.5cqw] bg-white/45 p-[4%] text-[clamp(0.75rem,5.2cqw,1.25rem)] leading-snug [@container_(max-width:11rem)]:hidden">{card.oracle_text}</span>
      </span>
    </span>
  )
}

function Face({ card, large, lazy, className = '' }) {
  return (
    <OutsidePicture
      src={(large && card.image_uris.large) || card.image_uris.normal || card.image_uris.small} alt={large ? card.name : ''} loading={lazy ? 'lazy' : undefined}
      width={488} height={680} className={`mtg-card ${className}`} fallback={<Plain card={card} />}
    />
  )
}

const HAND = 7
const PART = 24
const PARTS = Math.ceil(175 / PART)

const MTGCards = () => {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [hand, setHand] = useState(0)
  const [selected, setSelected] = useState(null)
  const [dealt, setDealt] = useState([])
  const deck = useRef([])

  const deal = async (signal) => {
    if (deck.current.length < PART) {
      const { data, error } = await fetchMTG({ random: 'true' }, { signal })
      if (!data?.data) return { error: error || 'No answer' }
      deck.current = [...deck.current, ...data.data.map(withFront).filter(c => c.image_uris)
        .map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c)]
    }
    return { items: deck.current.splice(0, PART), done: false }
  }

  const find = async (page, signal) => {
    const part = (page - 1) % PARTS
    const { data, error } = await fetchMTG({ q: query, page: Math.floor((page - 1) / PARTS) + 1 }, { signal })
    // Scryfall answers 404 when nothing matches; the empty state says so.
    if (!data?.data) return /404/.test(error) ? { items: [], done: true } : { error: error || 'No answer' }
    const done = !data.has_more && (part + 1) * PART >= data.data.length
    return {
      items: data.data.slice(part * PART, (part + 1) * PART).map(withFront).filter(c => c.image_uris),
      total: done ? null : data.total_cards, // a few cards have no picture, so the end counts what is shown
      done,
    }
  }

  const feed = useAutoLoad({
    key: query ? `find ${query}` : `hand ${hand}`,
    load: ({ page, signal }) => (query ? find(page, signal) : deal(signal)),
  })
  const { items: cards } = feed

  // The first seven random cards are the hand; it stays while you search.
  useEffect(() => { if (!query && cards.length) setDealt(cards.slice(0, HAND)) }, [query, cards.length ? cards[0] : null]) // eslint-disable-line react-hooks/exhaustive-deps
  const rest = query ? cards : cards.slice(HAND)

  // Search-as-you-type: fire once the text settles for 450ms. Clearing
  // the input goes back to random cards.
  const debouncedSearch = useDebouncedValue(search, 450)
  useEffect(() => { setQuery(debouncedSearch.trim()) }, [debouncedSearch])
  const shuffle = () => { setSearch(''); setQuery(''); setHand(n => n + 1) }

  const download = async (url, name) => {
    try {
      const res = await fetch(url)
      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = objectUrl
      a.download = `${name}.jpg`
      a.click()
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch {
      window.open(url, '_blank')
    }
  }

  const copyOracle = async (card) => {
    const text = `${card.name}${card.mana_cost ? ` — ${card.mana_cost}` : ''}\n${card.type_line || ''}\n${card.oracle_text || ''}`
    try {
      await navigator.clipboard.writeText(text.trim())
      message.success('Card text copied')
    } catch {
      message.error('Could not copy')
    }
  }

  return (
    <div className="space-y-8">
      {(dealt.length > 0 || feed.busy) && (
        <Stage label="Your hand" className="bg-[radial-gradient(70%_110%_at_50%_100%,#3a2413,transparent_75%)]">
          {dealt.length ? (
            <Arrive watch={dealt} how="deal">
              <div className="mtg-hand">
                {dealt.map((c, i) => (
                  <div key={c.id} style={{ '--o': i - (dealt.length - 1) / 2 }}>
                    <button type="button" aria-label={c.name} onClick={() => setSelected(c)}>
                      <Face card={c} />
                    </button>
                  </div>
                ))}
              </div>
            </Arrive>
          ) : <div className="h-[20rem] sm:h-[26rem]"><StageWait>Shuffling</StageWait></div>}
          <div className="relative flex justify-center pb-8">
            <Button variant="primary" className="min-h-[52px] !rounded-full !px-8 !text-base !font-semibold" loading={feed.busy && !cards.length && !query} onClick={shuffle}>Deal a new hand</Button>
          </div>
        </Stage>
      )}

      <SearchField value={search} onChange={setSearch} onSubmit={(v) => setQuery(v.trim())} label="Search cards" placeholder="Dragon, or type:planeswalker" />

      <AutoLoad
        feed={feed} rows={rest} how={query ? 'rise' : 'deal'} unit={['card', 'cards']}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5"
        skeleton={<Bone className="mtg-card aspect-[488/680] w-full !rounded-[4.8%/3.5%]" />}
        empty={<Notice title="No card like that" action="Back to random cards" onAction={shuffle}>Try one word from its name or its text.</Notice>}
      >
        {rest.map(c => (
          <button key={c.id} type="button" aria-label={c.name} onClick={() => setSelected(c)} className="group mtg-card block w-full min-w-0">
            <Face card={c} lazy className="shadow-[0_10px_26px_-10px_rgb(0_0_0/0.6)] transition-transform duration-200 ease-out group-hover:-translate-y-1.5" />
          </button>
        ))}
      </AutoLoad>

      {selected && (
        <Dialog
          label={selected.name} onClose={() => setSelected(null)}
          picture={<Face key={selected.id} card={selected} large className="my-6 h-[48dvh] lg:my-0 lg:h-[88%]" />}
        >
          <h2 className={dialogTitle}>{selected.name}</h2>
          {selected.mana_cost && <p className="text-xl leading-none"><Symbols text={selected.mana_cost} /></p>}
          <p className="text-body text-ink-2">{selected.type_line}{selected.power && <span className="font-semibold text-ink-1"> {selected.power}/{selected.toughness}</span>}</p>
          {selected.oracle_text && <p className="whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink-1"><Symbols text={selected.oracle_text} /></p>}
          {selected.flavor_text && <p className="serif-accent whitespace-pre-line text-xl leading-snug text-ink-2">{selected.flavor_text}</p>}
          <p className="text-body text-ink-2">
            <span className="capitalize">{selected.rarity}</span>, {selected.set_name}{selected.collector_number ? ` no. ${selected.collector_number}` : ''}
            {selected.color_identity?.length > 0 && <>, played with <Symbols text={selected.color_identity.map((c) => `{${c}}`).join('')} /></>}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" onClick={() => download(selected.image_uris.large || selected.image_uris.normal, selected.name)}>Download</Button>
            <Button variant="secondary" className="min-h-[48px] !rounded-full !px-6" onClick={() => copyOracle(selected)}>Copy the text</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

export default MTGCards
