// The topics in the order of their shelves, and what one of them holds.
import { useEffect, useMemo, useState } from 'react'
import { BY_SECTION } from 'virtual:algorithms/counts'
import { loadNames, loadParts } from '../../data.js'
import { FAMILIES, LEVELS, SECTION_BY_ID, sectionsOf } from '../../sections.js'
import { useProgress } from '../progress'

export const SHELVES = FAMILIES.map((f) => ({ ...f, topics: f.topics.filter((id) => BY_SECTION[id]).map((id) => SECTION_BY_ID[id]) })).filter((f) => f.topics.length)
const ORDER = SHELVES.flatMap((f) => f.topics)

export const topicOf = (id) => ORDER.find((s) => s.id === id)
export const sizeOf = (topic) => BY_SECTION[topic.id]
export const around = (topic) => { const i = ORDER.indexOf(topic); return { before: ORDER[i - 1], after: ORDER[i + 1] } }

// What has been loaded stays, so that a topic seen before is there at once.
const ready = new Map()
export const fetchTopic = async (id) => {
  if (!ready.has(id)) {
    const { list, parts } = await loadParts(id)
    ready.set(id, { list, parts: parts.map((part) => ({ ...part, rows: list.filter((p) => p.part === part.id) })) })
  }
  return ready.get(id)
}

/** { list, parts: [{ id, title, about, rows }] }, null while it comes, { error } when it does not. */
export function useTopic(id) {
  const [got, setGot] = useState({})
  useEffect(() => {
    if (ready.has(id)) return undefined
    let here = true
    fetchTopic(id).then(() => here && setGot({ id }), () => here && setGot({ id, error: true }))
    return () => { here = false }
  }, [id])
  return ready.get(id) ?? (got.id === id && got.error ? got : null)
}

/** How much of each topic is solved, { topic: n }, and of each of its levels, { topic: [n, n, n, n] }.
    The names are fetched only for somebody who has solved some. */
export function useSolved() {
  const { solved } = useProgress(), some = Object.keys(solved).length > 0
  const [names, setNames] = useState(null)
  useEffect(() => {
    if (!some || names) return undefined
    let here = true
    const t = setTimeout(() => loadNames().then((list) => here && setNames(list), () => {}), 300)
    return () => { here = false; clearTimeout(t) }
  }, [some, names])
  return useMemo(() => {
    const done = {}, levels = {}
    for (const p of names ?? []) if (solved[p.slug]) for (const id of sectionsOf(p)) {
      done[id] = (done[id] ?? 0) + 1;
      (levels[id] ??= LEVELS.map(() => 0))[LEVELS.findIndex((l) => l.id === p.level)] += 1
    }
    return { done, levels }
  }, [names, solved])
}
export const useDone = () => useSolved().done
