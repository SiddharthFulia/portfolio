// The switch, for wherever it is offered. Not there on pages that need the light.
import { useLocation } from 'react-router-dom'
import { Button } from '../../ui'
import { canDarken, lightsOn, lightsOut, useDark } from './lights'

export default function LightsOut({ onUse, ...props }) {
  const dark = useDark()
  if (!canDarken(useLocation())) return null
  const onClick = (e) => { if (dark) lightsOn(); else lightsOut(e); onUse?.() }
  return <Button {...props} onClick={onClick}>{dark ? 'Lights on' : 'Lights out'}</Button>
}
