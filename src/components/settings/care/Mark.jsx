// One small mark that says of a row whether it is used. Words first, the colour only helps.
import { Eye, Link2, RotateCw, Unlink2 } from 'lucide-react'
import './advice.css'

const ICON = { remove: Unlink2, fine: RotateCw, look: Eye, keep: Link2 }

//   mark   what markOf() or rowMark() in unused.js say, null: nothing
export default function Mark({ mark }) {
  if (!mark) return null
  const Icon = ICON[mark.verdict]
  return <span className="ad-mark" data-verdict={mark.verdict}><Icon aria-hidden size={13} strokeWidth={2.25} /><span>{mark.text}</span></span>
}
