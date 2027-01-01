// Who made a set of data, its licence, and what is different here. Nothing for what was made here.
//   <Credit of={setOf(id)} name />     name   begins with the title of the set, where the line stands far from it
// CC BY asks for all of this wherever the data is used: source and licence stand there with their links, the changes unfold below.
import { useId, useState } from 'react'
import { Button } from '../../../components/ui'

const Out = ({ to, children }) => <a className="ml-link" href={to} target="_blank" rel="noopener">{children}</a>

export default function Credit({ of: set, name = false, className = '' }) {
  const [open, setOpen] = useState(null), id = useId()
  if (!set?.source?.url) return null
  const { title, source, licence, changes, notice } = set, shown = open === set.id
  return (
    <div className={`ml-small ml-credit ${className}`}>
      <p>
        {name ? <><b>{title}</b> from </> : 'From '}<Out to={source.url}>{source.name}</Out>
        {licence?.name && <>, licence {licence.url ? <Out to={licence.url}>{licence.name}</Out> : licence.name}</>}
        {(changes || notice) && <>. <Button variant="bare" className="ml-credit-open" aria-expanded={shown} aria-controls={id} onClick={() => setOpen(shown ? null : set.id)}>What is different here</Button></>}
      </p>
      <div id={id} hidden={!shown}>{shown && <>{changes && <p>{changes}</p>}{notice && <p>{notice}</p>}</>}</div>
    </div>
  )
}
