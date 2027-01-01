// The questions of this tab: delete, stop, close a place. Each says exactly what it does, and the
// button that leaves everything as it is has the focus.
import { Input, Modal } from 'antd'
import { mlDelete, mlPlace, mlStop } from '../../../api/mlOwner'
import { notice } from '../../../lib/notice'
import { plain } from '../../../lib/plainError'
import { goneWords, nameOf, PLACE, questionOf, stopWords } from './say'

const over = () => document.querySelector('.hs-over[open]') // the card on a narrow window lies above everything, so a question has to stand in it
const TALL = { className: '!min-h-[44px]' }
/** act() gives what then() gets, once the question is gone: the card under it may close because of it, and a question in a closed card would never end its way out. */
function ask({ title, content, ok, keep, danger = true, act, then }) {
  const card = over()
  let came = null
  const tell = () => { const now = came; came = null; if (now) then(now) }
  Modal.confirm({
    ...(card && { getContainer: card, keyboard: false }),
    title, content, okText: ok, cancelText: keep, centered: true, focusable: { autoFocusButton: 'cancel' }, okButtonProps: { danger, ...TALL }, cancelButtonProps: TALL, afterClose: tell,
    onOk: async () => { came = await act(); if (card && !card.open) tell() }, // closed meanwhile, with the button of the browser
  })
}
const failed = (error) => `The server didn't confirm that. ${plain(error)}`

/** then({ ids }) after it is gone, or then({ error }) when nobody knows. */
export function askDelete(kind, items, then) {
  const q = questionOf(kind, items), ids = items.map((x) => (kind === 'people' ? x.no : x.id))
  ask({
    title: q.title, ok: q.ok, keep: q.keep,
    content: <><p>{q.says}</p>{q.names.length > 0 && <ul className="mlo-names" tabIndex={0} aria-label="All that goes">{q.names.map((n, i) => <li key={ids[i]}>{n}</li>)}</ul>}</>,
    act: async () => {
      const { data, error, status } = await mlDelete(kind, ids)
      if (error && status !== 404) return { error: failed(error) }
      notice.success(goneWords(data ?? { deleted: {} }))
      return { ids }
    },
    then,
  })
}
/** then({ run }) as it stands afterwards, or then({ error }). */
export function askStop(run, then) {
  const { title, says } = stopWords(run)
  ask({
    title, content: says, ok: 'Stop the run', keep: 'Let it go on',
    act: async () => {
      const { data, error, status } = await mlStop(run.id)
      return error ? { error: status === 409 || status === 404 ? `${nameOf('runs', run)} is over already.` : failed(error) } : { run: data.run }
    },
    then,
  })
}
/** Opening needs no question, closing does. */
export function askPlace(where, closed, other, then) {
  const act = async (on, why) => { const { error } = await mlPlace(where, on, why); return error ? { error: failed(error) } : { on } }
  if (closed) { act(true).then(then); return }
  let why = ''
  ask({
    title: `Take no new runs on the ${PLACE[where].toLowerCase()}?`, ok: 'Close it for new runs', keep: 'Keep it open', danger: false,
    content: (
      <>
        <p>Who is training goes on to the end, and who waits keeps the place in the line. Visitors can still train in their browser{other ? ` and on the ${PLACE[other].toLowerCase()}` : ''}. It stays closed until you open it again.</p>
        <label className="mlo-why">A note for yourself<Input size="large" maxLength={120} placeholder="Not needed" onChange={(e) => { why = e.target.value }} /></label>
      </>
    ),
    act: () => act(false, why.trim()),
    then,
  })
}
