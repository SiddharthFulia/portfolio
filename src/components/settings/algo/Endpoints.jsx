// What the server can be asked for this section, with its calls of the last hour while somebody looks.
// The same guide, figures and lines as in Settings, APIs.
import { useCallback, useMemo, useRef, useState } from 'react'
import { Bone, Button, ButtonLink } from '../../ui'
import { Section } from '../apis/ApisTable'
import { Shown } from '../apis/ApiDetailPane'
import { arrange, figures } from '../apis/guide'
import useGuide, { EVERY, useLookedAt } from '../apis/useGuide'
import { toTop } from './words'
import '../apis/guide.css'

const OWN = '/api/admin/algo'

export default function Endpoints() {
  const root = useRef(null), { guide, live, again } = useGuide(useLookedAt(root), null)
  const sections = useMemo(() => (guide.data ? arrange(guide.data).sections : null), [guide.data])
  const [open, setOpen] = useState(() => new Set(['algo'])), toggle = useCallback((id) => setOpen((was) => { const next = new Set(was); if (!next.delete(id)) next.add(id); return next }), [])
  const mine = useMemo(() => sections && [
    sections.find((s) => s.id === 'algo'),
    { id: 'algo-owner', title: 'This page', about: 'What these pages of the settings ask. Only while the vault is open.', rows: sections.flatMap((s) => s.rows).filter((r) => r.address.startsWith(OWN)) },
  ].filter((s) => s?.rows.length), [sections])
  const shown = useMemo(() => (mine ? figures(mine, '60', { live: live.data }) : null), [mine, live.data])
  const state = live.state === 'here' ? `Live, renewed every ${EVERY / 1000} seconds. Calls of the last 60 minutes.` : live.state === 'asking' ? 'Asking the server' : live.state === 'locked' ? 'The live figures are behind the vault.' : 'No live figures at the moment.'
  return (
    <div ref={root} className="ag">
      <section className="ag-panel ag-all" aria-label="What the server can be asked">
        <header className="ag-top">
          <h2 className="text-panel font-semibold">API</h2>
          <p className="ag-state">{live.state === 'here' && <i key={live.at} aria-hidden className="ag-beat" />}{mine ? state : ''}</p>
          <ButtonLink to="/settings?tab=apis" onClick={toTop} className="!min-h-[44px]">All APIs</ButtonLink>
        </header>
        {mine?.length ? (
          <Shown.Provider value={shown}>
            <ul className="ag-sections">{mine.map((s) => <Section key={s.id} section={s} open={open.has(s.id)} onToggle={toggle} all={s.rows.length} shown={shown} span="60" words="" />)}</ul>
          </Shown.Provider>
        ) : mine ? <p className="ag-none">This server doesn't say yet what it can be asked about the algorithms.</p>
          : guide.state === 'asking' ? <div role="status" aria-label="Loading"><Bone className="mt-6 h-64" /></div>
            : <div className="ag-none" role="alert"><p>{guide.state === 'locked' ? 'The guide is behind the vault.' : 'The server doesn\'t answer.'}</p><Button className="!min-h-[44px]" onClick={again}>{guide.state === 'locked' ? 'Open the vault' : 'Try again'}</Button></div>}
      </section>
    </div>
  )
}
