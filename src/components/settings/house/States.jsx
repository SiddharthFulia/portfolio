// What stands there instead of numbers.
import { useVault } from '../../../contexts/VaultContext'
import { Button } from '../../ui'

/** The press brings up the box of the vault. What asks with useAnswer goes on by itself once that is open; the others get `onOpen`. */
function OpenVault({ onOpen, ...rest }) {
  const { requireUnlock } = useVault()
  return <Button className="!min-h-[44px]" onClick={async () => { if (await requireUnlock()) onOpen?.() }} {...rest}>Open the vault</Button>
}

/** Nothing came back. 503: the server runs, this part of it doesn't. 404: a server that doesn't know it yet. */
export function NoAnswer({ status, what, onAgain }) {
  const { isUnlocked } = useVault(), off = status === 503 || status === 404
  if (!isUnlocked) return <div role="alert" className="hs-state"><p className="hs-state-head">The vault is closed</p><p>Open it to see what stands here.</p><OpenVault size="large" onOpen={onAgain} /></div>
  return (
    <div role="alert" className="hs-state">
      <p className="hs-state-head">{off ? `${what} aren't available right now` : 'The server doesn\'t answer'}</p>
      <p>{off ? 'The server says this part is off, or it doesn\'t have it yet.' : 'It may be busy, or the connection is down.'}</p>
      <Button size="large" className="!min-h-[44px]" onClick={onAgain}>Try again</Button>
    </div>
  )
}

export const Nothing = ({ head, children }) => <div className="hs-state"><p className="hs-state-head">{head}</p>{children && <p>{children}</p>}</div>

/** Asked again without an answer: the numbers on show are the ones from before. */
export function Stale({ error }) {
  const { isUnlocked } = useVault()
  if (!error) return null
  return isUnlocked ? <p role="alert" className="hs-stale">The server didn't answer. These are the numbers from before.</p>
    : <div role="alert" className="hs-stale hs-shut"><p>The vault is closed. These are the numbers from before.</p><OpenVault /></div>
}
