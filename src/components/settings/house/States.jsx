// What stands there instead of numbers.
import { Button } from '../../ui'

/** Nothing came back. 503: the server runs, this part of it doesn't. 404: a server that doesn't know it yet. */
export function NoAnswer({ status, what, onAgain }) {
  const off = status === 503 || status === 404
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
export const Stale = ({ error }) => (error ? <p role="alert" className="hs-stale">The server didn't answer. These are the numbers from before.</p> : null)
