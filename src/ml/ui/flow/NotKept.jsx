// One line under a result whose trained model was not kept: it can't answer questions later. Nothing in every other case.
//
//   <NotKept run={t} onSaved={() => …} />
//     onSaved   leads to the list of trained models, shown when that list is full
import { Button } from '../../../components/ui'
import { useRead } from '../run/training.js'
import { NOT_KEPT } from './words.js'
import './flow.css'

export default function NotKept({ run, onSaved }) {
  const code = useRead(run, (t) => t.remote?.notKept ?? null)
  if (!code) return null
  return (
    <p className="mlf-notkept ml-small" role="status">
      {NOT_KEPT[code] ?? NOT_KEPT.DISK_FULL}
      {code === 'FULL' && onSaved && <> <Button variant="bare" className="ml-link mlf-inline" onClick={onSaved}>Show my models</Button></>}
    </p>
  )
}
