// Settings → APIs: a guide to everything the server can be asked.
//
//   • How much is going on, and where: by the minute while the page is looked at, or by the hour.
//   • "With other people": the way of one match, from a key to every screen, with the live figures.
//   • All endpoints, section by section, in plain words, with a search.
//
// guide.js makes the figures, useGuide.js asks for them. An older server knows neither the guide nor the
// minutes: then the public list and the hours are shown, and the page says so.
import { useCallback, useMemo, useRef, useState } from 'react'
import { Bone, Button } from '../ui'
import ApisOverview from './apis/ApisOverview'
import ApisTable from './apis/ApisTable'
import Together from './apis/Together'
import { arrange, figures } from './apis/guide'
import useGuide, { useLookedAt } from './apis/useGuide'
import './apis/guide.css'

function Waiting({ state, onAgain }) {
  if (state === 'asking') return <div className="ag-panel ag-lead" role="status" aria-label="Loading the guide"><Bone className="h-8 w-48" /><Bone className="mt-6 h-64" /></div>
  const locked = state === 'locked'
  return (
    <div role="alert" className="ag-panel ag-sorry">
      <p>{locked ? 'The guide is behind the vault' : 'The server doesn\'t answer'}</p>
      <p>{locked ? 'Open the vault to see it.' : 'It may be starting, or the line is down. This page keeps asking.'}</p>
      <Button size="large" className="!min-h-[44px]" onClick={onAgain}>{locked ? 'Open the vault' : 'Ask now'}</Button>
    </div>
  )
}

export default function ApisTab() {
  const root = useRef(null), looked = useLookedAt(root)
  const [picked, setPicked] = useState(null), [wanted, setWanted] = useState(null)
  const [plain, setPlain] = useState(false) // no minutes from this server
  const span = picked ?? (plain ? '24' : '60')
  const { guide, live, usage, again } = useGuide(looked, span === '60' ? null : Number(span))
  if (plain !== (live.state === 'none')) setPlain(live.state === 'none')

  const arranged = useMemo(() => (guide.data ? arrange(guide.data) : null), [guide.data])
  const shown = useMemo(() => (arranged ? figures(arranged.sections, span, { live: live.data, usage: usage.data }) : null), [arranged, span, live.data, usage.data])
  const open = useCallback((id) => setWanted({ id }), [])
  return (
    <div ref={root} className="ag">
      {!arranged ? <Waiting state={guide.state} onAgain={again} /> : (
        <>
          <ApisOverview shown={shown} live={live} usage={usage} span={span} spans={plain ? ['24', '168'] : ['60', '24', '168']} onSpan={setPicked} onOpen={open} onAgain={again} away={span === '60' ? live.state !== 'asking' && live.state !== 'here' : usage.state === 'away'} />
          <Together section={arranged.sections.find((s) => s.id === arranged.people)} flow={arranged.flow} live={live} onOpen={open} />
          <ApisTable guide={arranged} shown={shown} span={span} wanted={wanted} />
        </>
      )}
    </div>
  )
}
