// Which rows of how many are on show, and the way to the others.
//
//   <Pager page={2} size={50} total={2310} onPage={setPage} unit={['row', 'rows']} />
//   sizes, onSize   how many on a page can be chosen
//   all             how many there are, where only the first `total` can be reached
//   children        a sentence more below
import { useEffect, useState } from 'react'
import { InputNumber, Select } from 'antd'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../../ui'
import { count, number } from './say'
import './parts.css'

export const inFront = (node) => node?.closest('dialog') ?? document.body // what opens out of a dialog has to stand in it

export default function Pager({ page, size, total, onPage, unit = ['row', 'rows'], sizes, onSize, all = total, children }) {
  const pages = Math.max(1, Math.ceil(total / size)), [typed, setTyped] = useState(page)
  useEffect(() => setTyped(page), [page])
  const go = (to) => { const next = Math.min(pages, Math.max(1, Math.round(to) || page)); setTyped(next); if (next !== page) onPage(next) }
  const step = (name, Icon, to) => <Button variant="subtle" aria-label={name} title={name} disabled={to < 1 || to > pages || to === page} icon={<Icon size={18} />} onClick={() => go(to)} />
  return (
    <div className="pt-pager">
      <p>{pages > 1 ? <><b>{number((page - 1) * size + 1)} to {number(Math.min(total, page * size))}</b> of {number(all)}</> : <b>{count(total, ...unit)}</b>}</p>
      {children && <p className="pt-more">{children}</p>}
      {sizes && total > sizes[0] && <div className="pt-page-size"><Select aria-label={`How many ${unit[1]} on a page`} value={size} onChange={onSize} options={sizes.map((n) => ({ value: n, label: `${n} a page` }))} getPopupContainer={inFront} popupMatchSelectWidth={false} /></div>}
      {pages > 1 && (
        <nav className="pt-pages" aria-label="Pages">
          {step('First page', ChevronFirst, 1)}{step('Page before', ChevronLeft, page - 1)}
          <label><span className="sr-only">Page</span><InputNumber controls={false} min={1} max={pages} precision={0} value={typed} onChange={setTyped} onPressEnter={() => go(typed)} onBlur={() => go(typed)} /><span>of {number(pages)}</span></label>
          {step('Next page', ChevronRight, page + 1)}{step('Last page', ChevronLast, pages)}
        </nav>
      )}
    </div>
  )
}
