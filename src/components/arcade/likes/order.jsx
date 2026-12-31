// The order of the games on /codex: by kind as they are, or the most played or most
// liked first. The address keeps the choice (?order=played), so a link brings it.
//
//   const { order, setOrder, ready, inOrder } = useOrder()
//   {ready && <OrderChoice value={order} onChange={setOrder} />}
//   inOrder(sections)        the sections as they come in, or in this order: first the
//                            games that have a number, then the others
//
// The choice is only there when there are numbers to go by. They are taken once, so
// that no card walks away under the finger that likes it.
import { useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { useNumbers } from './store'

const KIND = 'kind'
const ORDERS = [{ key: KIND, label: 'By kind' }, { key: 'played', label: 'Most played' }, { key: 'liked', label: 'Most liked' }]
// Between two games with the same number the other one decides, then the order they have anyway.
const BY = { played: ({ plays, seconds }) => [plays, seconds], liked: ({ likes, plays }) => [likes, plays] }

export function useOrder() {
  const { search, hash } = useLocation(), go = useNavigate()
  const now = useNumbers(), first = useRef(null)
  first.current ??= now
  const numbers = first.current, ready = Boolean(numbers) && Object.keys(numbers).length > 0
  const asked = new URLSearchParams(search).get('order')
  const order = ready && BY[asked] ? asked : KIND
  const setOrder = (to) => {
    first.current = now
    const next = new URLSearchParams(search)
    if (to === KIND) next.delete('order'); else next.set('order', to)
    go({ search: next.toString(), hash }, { replace: true, preventScrollReset: true })
  }
  const inOrder = (sections) => {
    if (order === KIND) return sections
    const of = (game) => (numbers[game.slug] ? BY[order](numbers[game.slug]) : [0, 0])
    const all = sections.flatMap((s) => s.games), counted = all.filter((g) => of(g)[0] > 0)
    const [a, b] = [counted.sort((x, y) => of(y)[0] - of(x)[0] || of(y)[1] - of(x)[1]), all.filter((g) => !(of(g)[0] > 0))]
    return [
      { cat: ORDERS.find((o) => o.key === order).label, id: order, games: a, soon: [], total: a.length },
      { cat: 'All others', id: 'others', games: b, soon: sections.flatMap((s) => s.soon), total: b.length },
    ].filter((s) => s.games.length + s.soon.length > 0)
  }
  return { order, setOrder, ready, inOrder }
}

export const OrderChoice = ({ value, onChange }) => (
  <CategoryRail label="Order of the games" options={ORDERS} value={value} onChange={onChange} small marks={false} className="heart-order" />
)
