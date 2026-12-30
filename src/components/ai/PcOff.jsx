// Under a start button: my PC is off, so this one is made later, and what
// works right away instead. Nothing is shown while the PC is on or not asked yet.
//
//   <PcOff ways={[{ label: 'Instant voice', go: () => … }, { label: 'Scenes', to: '/ai/3d' }]} />
//   <PcOff>What happens here in the meantime.</PcOff>
import { Button, ButtonLink } from '../ui'
import useWorkerStatus from '../../hooks/useWorkerStatus'

export default function PcOff({ children = 'It waits in line and starts when the PC is back.', ways = [], source = 'local', className = '' }) {
  if (useWorkerStatus(source).status !== 'offline') return null
  return (
    <div className={`mo-unfold text-center ${className}`}>
      <p className="text-sm leading-relaxed text-ink-2 [text-wrap:balance]">My PC is off right now. {children}{ways.length > 0 && ' These work right away:'}</p>
      {ways.length > 0 && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {ways.map(({ label, to, go }) => (to
            ? <ButtonLink key={label} to={to} className="min-h-[44px] !px-5">{label}</ButtonLink>
            : <Button key={label} className="min-h-[44px] !px-5" onClick={go}>{label}</Button>))}
        </div>
      )}
    </div>
  )
}
