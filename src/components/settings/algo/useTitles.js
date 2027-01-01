import { useEffect, useState } from 'react'
import { loadNames } from '../../../algorithms/data'
import { spaced } from './words'

/** The titles of the questions, as (slug) => title. Until they are here, or for one this page doesn't know, the words of its address. */
export default function useTitles() {
  const [titles, setTitles] = useState(null)
  useEffect(() => {
    let on = true
    loadNames().then((all) => { if (on) setTitles(new Map(all.map((p) => [p.slug, p.title]))) }, () => {})
    return () => { on = false }
  }, [])
  return (slug) => titles?.get(slug) ?? spaced(slug)
}
