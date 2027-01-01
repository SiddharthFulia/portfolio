// Files to download and try, made in the browser from a seed.      <SampleFiles onFile={(file) => …} />
//   onFile   optional: "Use it here" hands the same file over without a download
import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '../../../components/ui'
import { saveBlob } from '../../../lib/saveFile'
import { sampleFiles } from '../run/stream.js'
import { many, size } from './fmt.js'
import Trouble from './Trouble.jsx'
import './flow.css'

function One({ sample: s, onFile }) {
  const [part, setPart] = useState(null), [trouble, setTrouble] = useState(null)
  const make = async (then) => {
    setPart(0); setTrouble(null)
    try { then(await s.make({ onPart: (p) => setPart(typeof p === 'number' ? p : p.part ?? 0) })) } catch (e) { setTrouble({ code: e.code, title: 'The file could not be made', message: 'There may not be enough memory for it on this device. Take a smaller one.' }) }
    setPart(null)
  }
  const name = `${s.id}.csv`
  return (
    <li>
      <span><b>{s.title}</b><span className="ml-small">{s.about}</span><span className="ml-small ml-num">{many(s.rows)} rows, {size(s.bytes)}</span></span>
      <span className="mlf-acts">
        {onFile && <Button variant="secondary" disabled={part !== null} onClick={() => make((b) => onFile(new File([b], name, { type: 'text/csv' })))}>Use it here</Button>}
        <Button variant="secondary" disabled={part !== null} icon={<Download size={17} aria-hidden="true" />} aria-label={`Download ${s.title}`} onClick={() => make((b) => saveBlob(b, name))}>{part === null ? 'Download' : <span className="ml-num">{Math.round(part * 100)} %</span>}</Button>
      </span>
      {trouble && <Trouble quiet of={trouble} />}
    </li>
  )
}

export default function SampleFiles({ onFile }) {
  const [list, setList] = useState([])
  useEffect(() => { let on = true; sampleFiles().then((m) => on && setList(m.samples), () => {}); return () => { on = false } }, [])
  return list.length > 0 && <ul className="mlf-files">{list.map((s) => <One key={s.id} sample={s} onFile={onFile} />)}</ul>
}
