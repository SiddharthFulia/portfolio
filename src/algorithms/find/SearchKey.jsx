// The search of the library on every page of the section: a button, and the key "/".
// The window with the search is loaded when somebody is on the way to it.
//
//   <SearchKey />          44 px, a glass
//   <SearchKey wide />     with its name, as wide as its place
import { lazy, Suspense, useState } from 'react'
import { Search as Glass } from 'lucide-react'
import { Button } from '../../components/ui'
import useSlash from './useSlash.js'
import './find.css'

const load = () => import('./Search')
const Search = lazy(load)

export default function SearchKey({ wide = false }) {
  const [open, setOpen] = useState(false)
  useSlash(() => setOpen(true))
  return (
    <>
      <Button variant="bare" className="af-key" data-wide={wide || undefined} aria-haspopup="dialog" aria-expanded={open} aria-keyshortcuts="/" aria-label="Search problems, topics and lessons" title="Search ( / )" onPointerEnter={load} onFocus={load} onClick={() => setOpen(true)}>
        <Glass size={18} aria-hidden />{wide && <><span aria-hidden>Search</span><kbd aria-hidden>/</kbd></>}
      </Button>
      {open && <Suspense fallback={null}><Search onClose={() => setOpen(false)} /></Suspense>}
    </>
  )
}
