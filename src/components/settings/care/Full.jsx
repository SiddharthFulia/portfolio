// One line over Settings → Storage and Settings → Server while the disk of the server is nearly full.
import { TriangleAlert } from 'lucide-react'
import { Button } from '../../ui'
import { fullSays } from './rules'
import './care.css'

//   disk   { freeBytes, sizeBytes } or null     onClean   leads to where it can be cleaned
export default function Full({ disk, onClean }) {
  const says = fullSays(disk)
  return says && <div className="cr-full"><TriangleAlert aria-hidden size={18} /><p role="status">{says}</p>{onClean && <Button className="!min-h-11" onClick={onClean}>Go to Storage</Button>}</div>
}
