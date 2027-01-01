// Recipe gallery: one dish on the table with everything that goes into it
// around the plate, and the rest of the kitchen below.
//
// Data and pictures: TheMealDB (free, CORS-enabled, no key).
//   GET  /filter.php?c=<cat>                    → meals in a category
//   GET  /random.php                            → one whole recipe
//   GET  /lookup.php?i=<id>                     → a whole recipe
//   GET  /search.php?s=<q>                      → search by name

import { useState, useEffect, useRef } from 'react'
import useKind from '../../hooks/useKind'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad, useReveal } from '../ui'
import { Draw } from '../redesign/motion'
import { Dialog, FilterChips, FriendlyError, Notice, SearchField, Stage, StageWait, dialogBox, dialogTitle } from '../science/ModuleShell'
import Tile from './Tile'
import { DrawnDish, DrawnPart } from './drawn'
import { pictureReady } from './pictureReady'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { readAnswer } from '../../lib/plainError'
import './explore.css'

const API = 'https://www.themealdb.com/api/json/v1/1'

// Categories are stable: the featured 8 are written down here.
const CATEGORIES = ['Beef', 'Chicken', 'Dessert', 'Pasta', 'Seafood', 'Vegetarian', 'Breakfast', 'Pork']
const KINDS = ['Chicken', ...CATEGORIES.filter((c) => c !== 'Chicken')] // the first one is what the plain address shows
const CHIPS = CATEGORIES.map((name) => ({ key: name, label: name }))

const DOWN = { error: 'Recipe service is temporarily unavailable' }
const list = async (url, signal) => {
  const res = await fetch(`${API}${url}`, { signal })
  if (!res.ok) return { error: `Error ${res.status}` }
  const data = await readAnswer(res)
  return { items: Array.isArray(data?.meals) ? data.meals : [], done: true }
}
const oneAtRandom = (signal) => fetch(`${API}/random.php`, { signal }).then((r) => r.json()).then((d) => d?.meals?.[0] || null).catch(() => null)

// Eight at once: there are about 300 recipes, so they rarely all collide.
const hand = async (signal) => {
  const items = (await Promise.all(Array.from({ length: 8 }, () => oneAtRandom(signal)))).filter(Boolean)
  return items.length ? { items, done: true } : DOWN
}

const ingredientsOf = (m) => {
  const out = []
  for (let i = 1; i <= 20; i++) {
    const name = m[`strIngredient${i}`]?.trim()
    if (name) out.push({ name, measure: m[`strMeasure${i}`]?.trim() || '' })
  }
  return out
}
const partPicture = (name) => `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name)}-Small.png`
const aboutOf = (m) => [m.strArea, m.strCategory].filter((x) => x && x !== 'Unknown').join(', ')
// "STEP 1" and "2." on a line of their own say nothing the numbers here do not.
const stepsOf = (m) => (m.strInstructions || '').split(/\s*[\r\n]+\s*/).map((s) => s.replace(/^(step\s*)?\d+\s*[.):-]?\s+/i, '').replace(/^[▢•*-]\s*/, '').trim()).filter((s) => s && !/^(step\s*)?\d+[.:]?$/i.test(s))

const downloadImage = async (url, name) => {
  try {
    const res = await fetch(url)
    const blob = await res.blob()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${name || 'recipe'}.jpg`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  } catch {
    window.open(url, '_blank') // the file could not be read: show it instead
  }
}


const AROUND = 14
function Table({ dish, busy, onOpen, onNext }) {
  const [held, setHeld] = useState(null)
  const parts = ingredientsOf(dish)
  const around = parts.slice(0, AROUND)
  const shown = parts[held]
  return (
    <Stage label="One dish" className="!bg-[#17110c] bg-[radial-gradient(80%_100%_at_28%_40%,rgb(120_70_30/0.55),transparent_75%)]">
      <div className="grid items-center lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
        <div className="p-3 sm:p-6">
          <div className="food-table mx-auto w-full max-w-[34rem]">
            <OutsidePicture key={dish.idMeal} src={dish.strMealThumb} alt={dish.strMeal} className="food-plate food-served h-[60%] w-[60%] object-cover" fallback={<DrawnDish bare name={dish.strMeal} />} />
            <Draw on={dish.idMeal}>
              <div>
                {around.map(({ name, measure }, i) => (
                  <button
                    key={`${dish.idMeal}${i}`} data-pop type="button" className="food-part" style={{ '--a': `${i / around.length}turn` }}
                    aria-label={[measure, name].filter(Boolean).join(' ')} aria-pressed={held === i}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(i)} onPointerLeave={(e) => e.pointerType === 'mouse' && setHeld(null)}
                    onFocus={() => setHeld(i)} onBlur={() => setHeld(null)} onClick={() => setHeld(i)}
                  >
                    <OutsidePicture src={partPicture(name)} width={200} height={200} fallback={<DrawnPart name={name} />} />
                  </button>
                ))}
              </div>
            </Draw>
          </div>
        </div>
        <div className="p-6 pt-2 sm:p-10 sm:pt-2 lg:py-10 lg:pl-2">
          <p className="text-lg text-ink-2">{aboutOf(dish)}</p>
          <h2 className="mt-2 break-words text-[2.25rem] font-semibold leading-[1.04] tracking-[-0.03em] text-ink-1 sm:text-[3rem]">{dish.strMeal}</h2>
          <p aria-live="polite" className="mt-5 min-h-[3.5rem] text-lg leading-snug text-ink-2">
            {shown ? <><span className="font-semibold text-ink-1">{shown.name}</span>{shown.measure && `, ${shown.measure}`}</> : `${parts.length} things go into it.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="primary" className="min-h-[52px] !rounded-full !px-7 !text-base !font-semibold" onClick={onOpen}>How to make it</Button>
            <Button variant="secondary" className="min-h-[52px] !rounded-full !px-6 !text-base" loading={busy} onClick={onNext}>Another dish</Button>
          </div>
        </div>
      </div>
    </Stage>
  )
}

/** What you need, to be ticked off with a finger while the pan is on. */
function Needs({ parts }) {
  const [got, setGot] = useState(() => new Set())
  const flip = (i) => setGot((now) => { const next = new Set(now); if (!next.delete(i)) next.add(i); return next })
  return (
    <ul className="-mx-3 grid">
      {parts.map(({ name, measure }, i) => (
        <li key={i}>
          <button type="button" aria-pressed={got.has(i)} onClick={() => flip(i)} className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left transition-colors hover:bg-ink-1/[0.05]">
            <OutsidePicture src={partPicture(name)} width={40} height={40} loading="lazy" fallback={<DrawnPart name={name} />} className={`h-10 w-10 shrink-0 object-contain transition-opacity ${got.has(i) ? 'opacity-30' : ''}`} />
            <span className={`min-w-0 flex-1 break-words text-body font-medium ${got.has(i) ? 'text-ink-3 line-through' : 'text-ink-1'}`}>{name}</span>
            <span className={`max-w-[45%] break-words text-right text-[0.9375rem] ${got.has(i) ? 'text-ink-3 line-through' : 'text-ink-2'}`}>{measure}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Recipe({ meal, failed, picture, name, onRetry, onClose }) {
  const parts = meal ? ingredientsOf(meal) : []
  const steps = meal ? stepsOf(meal) : []
  const button = 'min-h-[48px] !rounded-full !px-6'
  return (
    <Dialog label={name} onClose={onClose} picture={<OutsidePicture src={picture} alt={name} className={`${dialogBox} !object-cover`} fallback={<DrawnDish name={name} />} />}>
      <h2 className={dialogTitle}>{name}</h2>
      {failed ? <FriendlyError error="It did not load" onRetry={onRetry} /> : !meal ? (
        <div role="status" aria-label="Loading the recipe" className="space-y-4 pt-2"><Bone className="h-5 w-1/2" />{Array.from({ length: 7 }, (_, i) => <Bone key={i} className="h-10 w-full" />)}</div>
      ) : (
        <>
          <p className="text-body text-ink-2">{[aboutOf(meal), ...(meal.strTags?.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4) || [])].join(', ')}</p>
          <h3 className="pt-3 text-xl font-semibold tracking-tight text-ink-1">You need</h3>
          <Needs key={meal.idMeal} parts={parts} />
          <h3 className="pt-3 text-xl font-semibold tracking-tight text-ink-1">Then</h3>
          <ol className="space-y-4">
            {steps.map((s, i) => (
              <li key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)] text-body leading-relaxed text-ink-1">
                <span aria-hidden className="serif-accent text-2xl leading-none text-accent">{steps.length > 1 ? i + 1 : ''}</span>
                <span className="min-w-0 break-words">{s}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3 pt-3">
            {meal.strYoutube && <Button variant="primary" className={`${button} !font-semibold`} href={meal.strYoutube} target="_blank" rel="noreferrer noopener">Watch it on YouTube</Button>}
            {meal.strSource && <Button variant="secondary" className={button} href={meal.strSource} target="_blank" rel="noreferrer noopener">Original recipe</Button>}
            <Button variant="secondary" className={button} onClick={() => downloadImage(meal.strMealThumb, meal.strMeal)}>Download the photo</Button>
          </div>
        </>
      )}
    </Dialog>
  )
}

const FoodGallery = () => {
  const [kind, setKind] = useKind(KINDS)
  const [mixed, setMixed] = useState(false) // a handful of everything
  const category = mixed ? null : kind
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [round, setRound] = useState(0)
  const [dish, setDish] = useState(null) // on the table: null while it is on its way, false when it did not come
  const [serving, setServing] = useState(false)
  const [open, setOpen] = useState(null) // { meal, picture, name, id, failed }
  const asked = useRef(null)

  const feed = useAutoLoad({
    key: query ? `find ${query}` : category || `hand ${round}`,
    id: (m) => m.idMeal,
    load: ({ signal }) => (query ? list(`/search.php?s=${encodeURIComponent(query)}`, signal)
      : category ? list(`/filter.php?c=${encodeURIComponent(category)}`, signal)
        : hand(signal)).catch(() => DOWN),
  })
  const shown = useReveal(feed.items, { key: feed.key, from: feed })

  const serve = async () => {
    setServing(true)
    const next = await oneAtRandom()
    // The next plate is only carried in once its photo is there.
    if (next) await pictureReady(next.strMealThumb, 3000)
    setDish((now) => next || now || false)
    setServing(false)
  }
  useEffect(() => { serve() }, [])

  const loadRandom = () => { setSearch(''); setQuery(''); setMixed(true); setRound(n => n + 1) }
  const pickCategory = (cat) => { setKind(cat); setMixed(false); setSearch(''); setQuery('') }

  // Search-as-you-type: fire once the text settles for 400ms. Clearing
  // the input falls back to the active category list.
  const debouncedSearch = useDebouncedValue(search, 400)
  useEffect(() => { setQuery(debouncedSearch.trim()) }, [debouncedSearch])

  const openRecipe = async (m) => {
    const id = m.idMeal
    asked.current = id
    const base = { id, name: m.strMeal, picture: m.strMealThumb, meal: m.strInstructions ? m : null, failed: false }
    setOpen(base)
    if (base.meal) return
    const meal = await fetch(`${API}/lookup.php?i=${id}`).then((r) => r.json()).then((d) => d?.meals?.[0] || null).catch(() => null)
    if (asked.current === id) setOpen((now) => now && { ...now, meal, failed: !meal })
  }

  return (
    <div className="space-y-8">
      {dish ? <Table dish={dish} busy={serving} onNext={serve} onOpen={() => openRecipe(dish)} />
        : dish === null && <Stage label="One dish" className="min-h-[30rem] lg:min-h-[36rem]"><StageWait>Setting the table</StageWait></Stage>}

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchField className="sm:flex-1" value={search} onChange={setSearch} onSubmit={(v) => setQuery(v.trim())} label="Search recipes" placeholder="Curry, pie, pancakes" />
          <Button variant="secondary" className="min-h-[56px] !rounded-2xl !px-6 !text-base" onClick={loadRandom}>Eight at random</Button>
        </div>
        <FilterChips label="Kind of dish" options={CHIPS} value={search ? null : category} onChange={pickCategory} />
      </div>

      <AutoLoad
        feed={shown} how="photo" unit={['recipe', 'recipes']} first={12}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        skeleton={<><Bone className="aspect-square w-full !rounded-none" /><div className="p-4"><Bone className="h-5 w-3/4" /></div></>}
        empty={<Notice title={`Nothing on the menu for "${query}"`} action="Eight at random" onAction={loadRandom}>Try one word, such as curry or soup.</Notice>}
      >
        {shown.items.map(m => (
          <Tile key={m.idMeal} onClick={() => openRecipe(m)}>
            <span className="block overflow-hidden"><OutsidePicture src={`${m.strMealThumb}/medium`} width={500} height={500} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" fallback={<DrawnDish name={m.strMeal} />} /></span>
            <span className="block break-words p-4 text-[1.0625rem] font-semibold leading-snug text-ink-1">{m.strMeal}</span>
          </Tile>
        ))}
      </AutoLoad>

      {open && <Recipe key={open.id} {...open} onRetry={() => openRecipe({ idMeal: open.id, strMeal: open.name, strMealThumb: open.picture })} onClose={() => { asked.current = null; setOpen(null) }} />}
    </div>
  )
}

export default FoodGallery
