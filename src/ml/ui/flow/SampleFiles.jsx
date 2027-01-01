// Files to download and try: small ones with the troubles of real files, and large ones, made in the browser from a seed.
//   <SampleFiles onFile={(file) => …} />       onFile   optional: "Use it here" hands the same file over without a download
import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '../../../components/ui'
import { saveBlob } from '../../../lib/saveFile'
import { sampleFiles } from '../run/stream.js'
import { many, size } from './fmt.js'
import Trouble from './Trouble.jsx'
import './flow.css'

function One({ sample: s, onFile }) {
  const [part, setPart] = useState(null), [trouble, setTrouble] = useState(null), busy = part !== null
  const make = async (then) => {
    setPart(0); setTrouble(null)
    try { then(await s.make({ onPart: setPart })) } catch { setTrouble({ code: 'FAILED', title: 'The file could not be made', message: 'There may not be enough memory for it on this device. Take a smaller one.' }) }
    setPart(null)
  }
  return (
    <li>
      <span>
        <b>{s.title}</b><span className="ml-small">{s.about}</span>
        <span className="ml-small ml-num">{many(s.rows)} rows{s.bytes ? `, ${size(s.bytes)}` : ''}</span>
        {s.source?.url && <span className="ml-small">From <a className="ml-link" href={s.source.url} target="_blank" rel="noreferrer">{s.source.name}</a></span>}
      </span>
      <span className="mlf-acts">
        {onFile && <Button variant="secondary" disabled={busy} aria-label={`Use ${s.title} here`} onClick={() => make(onFile)}>Use it here</Button>}
        <Button variant="secondary" disabled={busy} icon={<Download size={17} aria-hidden="true" />} aria-label={`Download ${s.title}`} onClick={() => make((f) => saveBlob(f, f.name))}>{busy && s.bytes ? <span className="ml-num">{Math.round(part * 100)}%</span> : 'Download'}</Button>
      </span>
      {trouble && <Trouble quiet of={trouble} />}
    </li>
  )
}

export default function SampleFiles({ onFile }) {
  const [list, setList] = useState([])
  useEffect(() => { let on = true; sampleFiles().then((all) => on && setList(all), () => {}); return () => { on = false } }, [])
  return list.length > 0 && <ul className="mlf-files">{list.map((s) => <One key={s.id} sample={s} onFile={onFile} />)}</ul>
}
