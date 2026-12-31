// The order of the games on /codex: by kind as they are, or the most played or most
// liked first. The address keeps the choice (?order=played), so a link brings it.
//
//   const { inOrder, ...choice } = useOrder(games)      games: all there are on the page
//   <OrderChoice {...choice} />
//   inOrder(sections)        the sections as they come in, or in this order: first the
//                            games that have a number, then all others as they always stand
//
// "Most played" is offered once eight games have been played, "Most liked" once eight are
// liked; with fewer it would be an order of nearly nothing. The numbers are taken once,
// so that no card walks away under the finger that likes it.
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { useNumbers } from './store'
import './heart.css'

const KIND = 'kind', ENOUGH = 8
const ORDERS = [{ key: KIND, label: 'By kind' }, { key: 'played', label: 'Most played' }, { key: 'liked', label: 'Most liked' }]
// Between two games with the same number the other one decides, then the order they have anyway.
const BY = { played: ({ plays, seconds }) => [plays, seconds], liked: ({ likes, plays }) => [likes, plays] }

// Was the choice there on the last visit? Then its place is kept free until the numbers
// come, and nothing moves. Else there is no gap where nothing will come.
const THERE = 'codex.order'
const wasThere = () => { try { return localStorage.getItem(THERE) === '1' } catch { return false } }

export function useOrder(games) {
  const { search, hash } = useLocation(), go = useNavigate()
  const now = useNumbers(), first = useRef(null)
  first.current ??= now
  const numbers = first.current
  const of = (game, by) => (numbers?.[game.slug] ? BY[by](numbers[game.slug]) : [0, 0])
  const options = ORDERS.filter(({ key }) => key === KIND || games.filter((g) => of(g, key)[0] > 0).length >= ENOUGH)
  const ready = options.length > 1, room = ready || (!numbers && wasThere())
  useEffect(() => { if (numbers) try { localStorage.setItem(THERE, ready ? '1' : '0') } catch { /* private mode */ } }, [numbers, ready])
  const asked = new URLSearchParams(search).get('order')
  const order = options.some((o) => o.key === asked) ? asked : KIND
  const setOrder = (to) => {
    first.current = now
    const next = new URLSearchParams(search)
    if (to === KIND) next.delete('order'); else next.set('order', to)
    go({ search: next.toString(), hash }, { replace: true, preventScrollReset: true })
  }
  const inOrder = (sections) => {
    if (order === KIND) return sections
    const all = sections.flatMap((s) => s.games), by = (g) => of(g, order)
    const a = all.filter((g) => by(g)[0] > 0).sort((x, y) => by(y)[0] - by(x)[0] || by(y)[1] - by(x)[1]), b = all.filter((g) => !(by(g)[0] > 0))
    return [
      { cat: ORDERS.find((o) => o.key === order).label, id: order, games: a, soon: [], total: a.length },
      { cat: 'All others', id: 'others', games: b, soon: sections.flatMap((s) => s.soon), total: b.length },
    ].filter((s) => s.games.length + s.soon.length > 0)
  }
  return { order, setOrder, options, room, inOrder }
}

export const OrderChoice = ({ order, setOrder, options, room }) => room && (
  <div className="codex-order">
    {options.length > 1 && <CategoryRail label="Order of the games" options={options} value={order} onChange={setOrder} small marks={false} />}
  </div>
)
