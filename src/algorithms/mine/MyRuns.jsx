// The runs of one question, newest first, for its page. Guests have them too.
//
//   <MyRuns slug onOpen={({ lang, version, code }) => …} />      320 to 900 px wide
import { Button } from '../../components/ui'
import Run from './Run'
import useRuns from './useRuns.js'
import './mine.css'

export default function MyRuns({ slug, onOpen }) {
  const { runs, total, state, say, missed, more, busy, again, drop } = useRuns({ slug })
  return (
    <div className="am-runs">
      {state === 'away' && <div className="am-none" role="alert"><p>Your runs can’t be shown right now. {say}</p><Button className="!min-h-[44px]" onClick={again}>Try again</Button></div>}
      {state === 'loading' && !runs.length && <div className="am-wait" aria-label="Loading your runs" />}
      {runs.length > 0 && <ul>{runs.map((r) => <Run key={r.key ?? r.id} run={r} onOpen={onOpen} onDelete={() => drop(r)} />)}</ul>}
      {!runs.length && (state === 'ready' || state === 'old') && <p className="am-none">No runs yet. Every Run and Submit shows up here, with its code.</p>}
      {state === 'old' && runs.length > 0 && <p className="am-note">They stay here until you leave the page.</p>}
      {more && <Button className="!min-h-[44px]" disabled={busy} onClick={more}>{busy ? 'Loading' : `Older runs, ${total - runs.length} more`}</Button>}
      {missed && <p role="alert" className="am-not">{missed}</p>}
    </div>
  )
}
