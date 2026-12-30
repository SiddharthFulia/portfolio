// The practice set at the end of a lesson page.
import { useEffect, useState } from 'react'
import { loadForTopic } from '../data.js'
import Practice from './Practice'
import './library.css'

export default function ForTopic({ slug }) {
  const [set, setSet] = useState(null)
  useEffect(() => {
    let here = true
    loadForTopic(slug).then((list) => here && setSet({ slug, list }), () => {})
    return () => { here = false }
  }, [slug])
  if (set?.slug !== slug || !set.list?.length) return null
  return (
    <section className="mt-20" aria-labelledby="practice">
      <h2 id="practice" className="mb-7 text-h2 font-semibold">Problems to practise</h2>
      <Practice list={set.list} />
    </section>
  )
}
