// What a search on the hub finds: topics and their parts, then lessons, then problems.
import { useMemo } from 'react'
import Library from '../Library'
import { findLessons, findPlaces } from './find.js'
import Hits from './Hits'

export default function Everything({ query, onClear }) {
  const places = useMemo(() => findPlaces(query), [query]), lessons = useMemo(() => findLessons(query), [query])
  return <><Hits key={query} places={places} lessons={lessons} /><Library query={query} others={places.length + lessons.length} onClear={onClear} /></>
}
