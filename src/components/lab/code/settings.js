// What the visitor has set on a demo, for the code beside it. A small store and
// not React state: a slider that moves draws the code again, not the demo.
//
//   useSettings({ seconds, gap })    in a demo: its settings, named as in labCode/<demo>/demo.js
//   useChosen(store)                 in the panel: what they are now
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'

export function createSettings() {
  let now = {}
  const ears = new Set()
  return {
    get: () => now,
    set(next) { now = next; ears.forEach((tell) => tell()) },
    listen(tell) { ears.add(tell); return () => ears.delete(tell) },
  }
}

export const SettingsContext = createContext(null)

export function useSettings(values) {
  const store = useContext(SettingsContext)
  const said = JSON.stringify(values)
  useEffect(() => store?.set(JSON.parse(said)), [store, said])
}

export const useNewSettings = () => useState(createSettings)[0]
export const useChosen = (store) => useSyncExternalStore(store.listen, store.get)
