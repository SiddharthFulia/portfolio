// What a search on the hub finds: topics and their parts, then lessons, then problems.
import { useMemo } from 'react'
import Library from '../Library'
import { findLessons, findPlaces, warm } from './find.js'
import Hits from './Hits'

warm() // this file is fetched when somebody goes to the field

export default function Everything({ query, onClear }) {
  const places = useMemo(() => findPlaces(query), [query]), lessons = useMemo(() => findLessons(query), [query])
  return <><Hits key={query} places={places} lessons={lessons} /><Library query={query} others={places.length + lessons.length} onClear={onClear} /></>
}
