// Lights out: the page is black and the pointer is a flashlight. Never on by
// itself. It lasts from page to page until the switch, Escape, or a page with work
// to do on it (see canDarken). Only this much is in the first download.
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { canDarken, lightsOn, useDark } from './lights'

export default function Flashlight() {
  const dark = useDark()
  const location = useLocation()
  const [Dark, setDark] = useState(null)
  useEffect(() => { if (!canDarken(location)) lightsOn() }, [location])
  useEffect(() => { if (dark && !Dark) import('./Dark').then((m) => setDark(() => m.default), lightsOn) }, [dark, Dark])
  return dark && Dark ? <Dark /> : null
}
