// Dog Explorer: guess the breed, then walk through all of them.
//
// Data source: dog.ceo (via /api/proxy/dogbreeds and friends). The API
// exposes a nested breed → sub-breeds map, and the breed of a photo is part of
// its address: …/breeds/hound-afghan/n02088094_1003.jpg

import { memo, useState, useEffect, useRef } from 'react'
import { Select } from 'antd'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad } from '../ui'
import { Result } from '../redesign/motion'
import { Dialog, Notice, SectionHeader, Stage, StageWait, dialogBox, dialogTitle } from '../science/ModuleShell'
import Tile from './Tile'
import { DrawnDog } from './drawn'
import { pictureReady } from './pictureReady'
import { fetchRandomDog, fetchDogBreeds, fetchDogBreed } from '../../api/nasa'

// "hound/afghan" is an Afghan hound, but "german/shepherd" is not a Shepherd
// german: these have the adjective first, and some are written in one word.
const FIRST = ['african', 'australian', 'finnish', 'german', 'rough']
const NAMES = {
  'african/wild': 'African wild dog', 'bullterrier/staffordshire': 'Staffordshire bull terrier', 'cattledog/australian': 'Australian cattle dog',
  cotondetulear: 'Coton de Tulear', 'danishswedish/farmdog': 'Danish-Swedish farmdog', 'frise/bichon': 'Bichon frise', 'hound/blood': 'Bloodhound',
  leonberg: 'Leonberger', 'mastiff/bull': 'Bullmastiff', mexicanhairless: 'Mexican hairless', mix: 'Mixed breed', 'mountain/bernese': 'Bernese mountain dog',
  'mountain/swiss': 'Swiss mountain dog', 'pointer/germanlonghair': 'German longhaired pointer', pyrenees: 'Great Pyrenees', 'retriever/curly': 'Curly-coated retriever',
  'retriever/flatcoated': 'Flat-coated retriever', sharpei: 'Shar pei', shihtzu: 'Shih tzu', stbernard: 'St Bernard', 'terrier/kerryblue': 'Kerry Blue terrier',
  'terrier/westhighland': 'West Highland terrier', 'waterdog/spanish': 'Spanish water dog',
}
const nameOf = (breed) => {
  if (NAMES[breed]) return NAMES[breed]
  const [kind, sub] = breed.split('/')
  const name = !sub ? kind : FIRST.includes(kind) ? `${kind} ${sub}` : `${sub} ${kind}`
  return name.charAt(0).toUpperCase() + name.slice(1)
}
const breedOf = (url) => (url.split('/breeds/')[1] || '').split('/')[0].replace('-', '/')
const withArticle = (name) => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`
const pick = (list) => list[Math.floor(Math.random() * list.length)]

// `download` is ignored for cross-origin links, so fetch the file first.
const download = async (url) => {
  try {
    const blob = await (await fetch(url)).blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = url.split('/').pop()
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  } catch {
    window.open(url, '_blank')
  }
}

/** One dog and four names. A dozen photos are asked for at a time. */
function useRound(breeds) {
  const queue = useRef([])
  const [round, setRound] = useState(null) // false when no photo came
  const next = async () => {
    if (!queue.current.length) {
      const { data } = await fetchRandomDog({ count: 12 })
      if (Array.isArray(data?.message)) queue.current = data.message.filter((u) => breedOf(u))
    }
    // The photo is there before the question is asked. Three are called, the
    // first one here is used, the others wait for their turn.
    const called = queue.current.splice(0, 3)
    const url = await Promise.any(called.map(async (u) => ((await pictureReady(u)) ? u : Promise.reject(new Error('no photo'))))).catch(() => null)
    if (!url) { setRound(false); return }
    queue.current.unshift(...called.filter((u) => u !== url))
    const right = breedOf(url)
    const names = [right]
    while (names.length < 4) { const other = pick(breeds).value; if (!names.includes(other)) names.push(other) }
    setRound({ url, right, names: names.map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(([, n]) => n) })
  }
  useEffect(() => { if (breeds.length > 3) next() }, [breeds]) // eslint-disable-line react-hooks/exhaustive-deps
  return [round, next]
}

const Mark = ({ right }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mo-pop h-5 w-5 shrink-0"><path d={right ? 'm5 13 4 4L19 7' : 'M7 7l10 10M17 7 7 17'} /></svg>
)

function Guess({ breeds, onBreed }) {
  const [round, next] = useRound(breeds)
  const [answer, setAnswer] = useState(null)
  const [streak, setStreak] = useState(0)
  const [busy, setBusy] = useState(false)
  if (round === null) return <Stage label="Guess the breed" className="min-h-[34rem] lg:min-h-[32rem]"><StageWait>Calling a dog</StageWait></Stage>

  const right = answer === round.right
  const choose = (name) => {
    if (answer) return
    setAnswer(name)
    setStreak((n) => (name === round.right ? n + 1 : 0))
  }
  const go = async () => { setBusy(true); await next(); setAnswer(null); setBusy(false) }
  if (!round) {
    return (
      <Stage label="Guess the breed">
        <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div aria-hidden className="h-72 overflow-hidden sm:h-[26rem] lg:h-auto lg:min-h-[34rem]"><DrawnDog name="nobody" /></div>
          <div className="flex flex-col items-start justify-center gap-6 p-6 sm:p-10">
            <h2 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-ink-1 sm:text-[2.75rem]">No dog came</h2>
            <p className="text-lg leading-snug text-ink-2">The photos are not coming through right now.</p>
            <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" loading={busy} onClick={go}>Call again</Button>
          </div>
        </div>
      </Stage>
    )
  }
  return (
    <Stage label="Guess the breed">
      <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="relative h-72 overflow-hidden sm:h-[26rem] lg:h-auto lg:min-h-[34rem]">
          <Result on={round.url} how="focus"><OutsidePicture key={round.url} src={round.url} alt={answer ? nameOf(round.right) : 'A dog whose breed you can guess'} className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" fallback={<DrawnDog name="nobody" />} /></Result>
        </div>
        <div className="flex flex-col justify-center p-6 sm:p-10">
          <h2 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-ink-1 sm:text-[2.75rem]">Which breed is this?</h2>
          <div className="mt-6 grid gap-2.5">
            {round.names.map((name) => {
              const isRight = answer && name === round.right
              const isWrong = answer === name && !isRight
              return (
                <button
                  key={`${round.url}${name}`} type="button" aria-disabled={!!answer} onClick={() => choose(name)}
                  className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border px-5 text-left text-lg font-medium transition-[background-color,border-color,opacity,transform] duration-200 ${
                    isRight ? 'border-transparent bg-[#35d07f] text-[#06210f]' : isWrong ? 'border-transparent bg-[#ff7a85] text-[#2b0408]'
                      : answer ? 'cursor-default border-line text-ink-1 opacity-45' : 'border-line-strong bg-white/[0.05] text-ink-1 hover:border-accent hover:bg-white/[0.09] active:scale-[0.985]'}`}
                >
                  {nameOf(name)}{(isRight || isWrong) && <Mark right={isRight} />}
                </button>
              )
            })}
          </div>
          <p aria-live="polite" className="mt-5 min-h-[1.75rem] text-lg leading-snug text-ink-2">
            {!answer ? '' : right ? (streak > 1 ? `Yes, and that makes ${streak} in a row.` : `Yes, ${withArticle(nameOf(round.right))}.`) : `This one is ${withArticle(nameOf(round.right))}.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant={answer ? 'primary' : 'secondary'} className="min-h-[48px] !rounded-full !px-6 !font-semibold" loading={busy} onClick={go}>{answer ? 'Next dog' : 'Skip this one'}</Button>
            {answer && <Button variant="secondary" className="min-h-[48px] !rounded-full !px-6" onClick={() => onBreed(round.right)}>More like this</Button>}
          </div>
        </div>
      </div>
    </Stage>
  )
}

// Hundreds of these can be on the page: only new ones are drawn.
const Dog = memo(function Dog({ url, large, named, onOpen }) {
  return (
    <Tile onClick={() => onOpen(url)} aria-label={`${nameOf(breedOf(url))}, open the photo`} className={`aspect-square ${large ? 'col-span-2 row-span-2' : ''}`}>
      <OutsidePicture src={url} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_35%] transition-transform duration-500 ease-out group-hover:scale-105" fallback={<DrawnDog name={nameOf(breedOf(url))} />} />
      {named && <span data-theme="dark" className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-3 pt-12 text-[0.9375rem] font-semibold leading-snug text-ink-1">{nameOf(breedOf(url))}</span>}
    </Tile>
  )
})

const DogExplorer = () => {
  const [breeds, setBreeds] = useState([]) // null when the names did not come
  const [selectedBreed, setSelectedBreed] = useState(null)
  const [round, setRound] = useState(0)
  const [selected, setSelected] = useState(null)
  const wall = useRef(null)
  // Every request is two dozen random ones. A breed ends when nothing new comes.
  const feed = useAutoLoad({
    key: `${selectedBreed || 'mix'}|${round}`, id: (url) => url, gap: 800,
    load: async ({ signal }) => {
      const { data, error } = selectedBreed
        ? await fetchDogBreed({ breed: selectedBreed, count: 24 }, { signal })
        : await fetchRandomDog({ count: 24 }, { signal })
      return Array.isArray(data?.message) ? { items: data.message, done: false } : { error: error || 'No answer' }
    },
  })

  useEffect(() => {
    fetchDogBreeds().then(({ data }) => {
      if (!data?.message) { setBreeds(null); return }
      setBreeds(Object.entries(data.message)
        .flatMap(([breed, subs]) => (FIRST.includes(breed) || breed === 'danishswedish' ? subs : ['', ...subs]).map((sub) => (sub ? `${breed}/${sub}` : breed)))
        .map((value) => ({ value, label: nameOf(value) }))
        .sort((a, b) => a.label.localeCompare(b.label)))
    })
  }, [])

  const showBreed = (breed) => {
    setSelected(null)
    setSelectedBreed(breed)
    wall.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <div className="space-y-10">
      {breeds && <Guess breeds={breeds} onBreed={showBreed} />}

      <section ref={wall} className="scroll-mt-28">
        <SectionHeader className="!items-center" trailing={
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Select
              showSearch allowClear size="large" placeholder="Any breed" aria-label="Breed" className="!h-12 sm:w-72"
              value={selectedBreed} onChange={breed => setSelectedBreed(breed || null)} options={breeds || []}
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              notFoundContent={breeds ? 'No breed of that name' : 'The list of breeds did not load'}
            />
            <Button variant="secondary" className="min-h-[48px] !rounded-xl !px-6 !text-base" onClick={() => setRound(n => n + 1)}>Shuffle</Button>
          </div>
        }><span key={selectedBreed} className="mo-rise inline-block">{selectedBreed ? nameOf(selectedBreed) : 'Dogs of all kinds'}</span></SectionHeader>

        <AutoLoad
          feed={feed} how="deal" unit={['photo', 'photos']} first={12}
          className="grid grid-flow-dense grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
          skeleton={<Bone className="aspect-square w-full !rounded-none" />}
          empty={<Notice title="No photos of this one yet" action="Dogs of all kinds" onAction={() => setSelectedBreed(null)} />}
        >
          {feed.items.map((url, i) => <Dog key={url} url={url} large={i % 9 === 0} named={!selectedBreed} onOpen={setSelected} />)}
        </AutoLoad>
      </section>

      {selected && (
        <Dialog label={nameOf(breedOf(selected))} onClose={() => setSelected(null)} picture={<OutsidePicture src={selected} alt={nameOf(breedOf(selected))} className={dialogBox} fallback={<DrawnDog name={nameOf(breedOf(selected))} />} />}>
          <h2 className={dialogTitle}>{nameOf(breedOf(selected))}</h2>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" onClick={() => download(selected)}>Download</Button>
            {!selectedBreed && <Button variant="secondary" className="min-h-[48px] !rounded-full !px-6" onClick={() => showBreed(breedOf(selected))}>More like this</Button>}
          </div>
        </Dialog>
      )}
    </div>
  )
}

export default DogExplorer
