// The GPU worker as a small pixel graphics card: grey with its corner broken
// off when the PC is away, rebuilt and lit when it comes back.
//
//   <WorkerPulse />                          card and "My PC is on", live
//   <WorkerPulse pill />                     the same as a pill
//   <WorkerPulse source="picture" />         the PC and its program for pictures (kinds: lib/pcWork.js)
//   <WorkerPulse source="cloud" />           the rented GPU, not the PC
//   <WorkerPulse status="offline" />         state from the caller, no polling
//   <WorkerPanel offline="…" online="…" />   the large card with a sentence
//   <WorkerWait working={…} sign={…} />      for a job that waits for the worker
//
// Drawing: lib/workerSprite.js. Status: hooks/useWorkerStatus.js.
// The text keeps the width of its longest state, so nothing around it moves. A
// pill is only as wide as its text; the spare room is outside its border. The
// class wp-fit does the same for the plain one, inside a frame of its own.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import useWorkerStatus, { useWorkerBusy } from '../../hooks/useWorkerStatus'
import { createSprite, spriteBox } from '../../lib/workerSprite'
import { announceWorker } from '../../lib/workerAnnounce'
import { IDLE, offWords } from '../../lib/pcWork'
import '../../styles/worker.css'

// Words for visitors: they don't know what a 5090 is, only that a PC can be off.
const nameOf = (source) => (source === 'cloud' ? 'The cloud' : 'My PC')
const inside = (name) => name.replace(/^(My|The)\b/, (w) => w.toLowerCase()) // in the middle of a sentence
const KIND = { sm: ['small', 1], md: ['large', 0.5], lg: ['large', 1] }

function Card({ size, status, known, busy, onBeat }) {
  const canvas = useRef(null)
  const sprite = useRef(null)
  const lastKnown = useRef(known)
  const beat = useRef(onBeat)
  beat.current = onBeat
  const [kind, scale] = KIND[size] || KIND.sm
  const box = spriteBox(kind, scale)
  const now = useRef({})
  now.current = { status, known, busy }

  useEffect(() => {
    const el = canvas.current
    sprite.current = createSprite(el, {
      kind, scale, ...now.current,
      onBeat: () => {
        el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: 0.25 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' })
        beat.current?.()
      },
    })
    return () => sprite.current.destroy()
  }, [kind, scale])

  useEffect(() => {
    // The whole show only for a real change; the first answer just settles in.
    const answer = status === 'online' || status === 'offline'
    const changed = answer && lastKnown.current && lastKnown.current !== status
    sprite.current.set(status, known, busy, !!changed)
    if (answer) lastKnown.current = status
  }, [status, known, busy])

  return (
    <span aria-hidden className="wp-card" style={{ width: box.width, height: box.height }}>
      <canvas ref={canvas} />
    </span>
  )
}

/** All texts on top of each other, one visible: the box never changes size. */
function Stack({ texts, show, className = '' }) {
  return (
    <span className={`wp-stack ${className}`}>
      {Object.entries(texts).map(([key, text]) => text && (
        <span key={key} aria-hidden={key !== show || undefined} data-on={key === show || undefined}>{text}</span>
      ))}
    </span>
  )
}

function useShown(source, given, busyProp) {
  const live = useWorkerStatus(given === undefined ? source : null)
  const answer = given === 'online' || given === 'offline' ? given : null
  const base = given === undefined ? live : { status: given || 'checking', known: answer, busy: false }
  const busy = base.status === 'online' && (busyProp ?? base.busy)
  return { ...base, busy }
}

function useAnnounce(name, status, source, pcOn) {
  useEffect(() => { announceWorker(name, status, source, pcOn) }, [name, status, source, pcOn])
}

export default function WorkerPulse({
  source = 'local', status: given, busy: busyProp, name = nameOf(source), size = 'sm', pill = false, labels, className = '',
}) {
  const { status, known, busy, pcOn } = useShown(source, given, busyProp)
  const root = useRef(null)
  useAnnounce(name, status, source, pcOn)
  const texts = {
    checking: `Checking ${inside(name)}`,
    online: `${name} is on`,
    busy: `${name} is working`,
    offline: `${name} is off`,
    unknown: `No answer from ${inside(name)}`,
    ...labels,
  }
  // Rare and long: only there while it is so, otherwise every pill would keep room for it.
  if (pcOn) texts.offline = offWords(texts.offline, pcOn)
  const onBeat = pill ? () => root.current?.animate(
    [{ boxShadow: '0 0 0 0 rgb(52 211 153 / 0.65)' }, { boxShadow: '0 0 0 9px rgb(52 211 153 / 0)' }],
    { duration: 620, easing: 'ease-out' },
  ) : undefined

  const box = (
    <span ref={root} data-status={status} data-idle={pcOn || undefined} className={`wp ${pill ? 'wp-pill wp-fit' : className}`}>
      <Card size={size} status={status} known={known} busy={busy} onBeat={onBeat} />
      <Stack texts={texts} show={busy ? 'busy' : status} />
    </span>
  )
  if (!pill) return box
  return (
    <span className={`wp-slot ${className}`} data-idle={pcOn || undefined}>
      <span aria-hidden className="wp-room" style={{ paddingLeft: spriteBox(...(KIND[size] || KIND.sm)).width + 30 }}>
        {Object.values(texts).map((text) => text && <span key={text}>{text}</span>)}
      </span>
      {box}
    </span>
  )
}

/**
 * The card with room to breathe and a sentence that says what it means here.
 * Give one sentence per state; every state keeps the same height.
 */
export function WorkerPanel({
  source = 'local', status: given, busy: busyProp, name = nameOf(source), size = 'lg', center = false,
  offline, online, checking = 'One moment.', unknown = 'The server is not answering. Trying again.', working,
  className = '', children,
}) {
  const { status, known, busy, pcOn } = useShown(source, given, busyProp)
  const halo = useRef(null)
  const before = useRef(null)
  const [back, setBack] = useState(false)
  useAnnounce(name, status, source, pcOn)

  useLayoutEffect(() => {
    if (status === 'online' && before.current === 'offline') setBack(true)
    if (status === 'offline') setBack(false)
    if (status === 'online' || status === 'offline') before.current = status
  }, [status])

  const show = busy ? 'busy' : status
  return (
    <div data-status={status} className={`wp-panel ${center ? 'wp-center' : ''} ${className}`}>
      <span className="wp-stage">
        <span ref={halo} aria-hidden className="wp-halo" />
        <Card size={size} status={status} known={known} busy={busy}
          onBeat={() => halo.current?.animate(
            [{ opacity: 1, transform: 'scale(0.7)' }, { opacity: 0.9, transform: 'scale(1.25)', offset: 0.4 }, { opacity: 0.5, transform: 'scale(1)' }],
            { duration: 900, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
          )} />
      </span>
      <div className="wp-words">
        <Stack className="wp-title" show={show === 'online' && back ? 'back' : show} texts={{
          checking: `Checking ${inside(name)}`,
          online: `${name} is on`,
          back: `${name} is back`,
          busy: `${name} is working`,
          offline: pcOn ? IDLE : `${name} is off`,
          unknown: `No answer from ${inside(name)}`,
        }} />
        <Stack className="wp-note" show={show} texts={{ checking, online, busy: working || online, offline: offWords(offline, pcOn), unknown }} />
        {children}
      </div>
    </div>
  )
}

/**
 * For a job that needs the worker: is it waiting for a PC that is off, or
 * already being worked on? `sign` is anything that changes when the job
 * reports something new, so a running job counts as a sign of life.
 */
export function WorkerWait({ source = 'local', working = false, sign = '', inline = false, size = 'md', className = '', children }) {
  useWorkerBusy(working, sign, source)
  if (inline) {
    const name = nameOf(source)
    return (
      <WorkerPulse source={source} busy={working} className={`wp-wrap ${className}`} labels={{
        online: `${name} is on. Starting soon.`,
        offline: `${name} is off. Starts when it's back.`,
        unknown: `No answer from ${inside(name)} right now.`,
      }} />
    )
  }
  return (
    <WorkerPanel source={source} busy={working} size={size} center className={className}
      online="Your job is in line and starts soon."
      working="Your job is running. You can leave this page, it keeps going."
      offline="Your job is saved and starts when it's back. You can leave this page."
      unknown="Your job is saved. The server is not answering, trying again.">
      {children}
    </WorkerPanel>
  )
}
