// What went wrong, as a calm sentence with a way out.
//
//   <Trouble of={t.trouble | error | 'CODE'} on={{ retry, here, server, fewer, settings, pick, saved, anew }} actions={[{ label, do }]} />
//     on       what the page can do. Each code knows which of them help, and in which order; `fewer` gets { rows }.
//              Signing in and loading the page again need nothing from the page.
//     actions  more buttons, as they are
//     quiet    no amber button: for a place where several can stand, or where another one leads
//   Also for errors of your own: { code?, title?, message, data? }.
import { lazy, Suspense, useEffect, useState } from 'react'
import { useWho } from '../../../lib/player/card'
import { Button } from '../../../components/ui'
import { until } from './fmt.js'
import { wordsFor } from './words.js'
import './flow.css'

const Window = lazy(() => import('../../../components/player/Window'))

/** The time that is left until `ms` after the error came, null when it is over. */
function useLeft(of, ms) {
  const [left, setLeft] = useState(ms)
  useEffect(() => {
    if (!ms) { setLeft(null); return undefined }
    const end = performance.now() + ms, tick = () => { const now = end - performance.now(); setLeft(now > 0 ? now : null); if (now <= 0) clearInterval(t) }
    const t = setInterval(tick, 1000)
    tick()
    return () => clearInterval(t)
  }, [of, ms])
  return left
}

export default function Trouble({ of, on = {}, actions = [], quiet = false }) {
  const me = useWho(), [login, setLogin] = useState(false)
  const words = of ? wordsFor(of) : null, left = useLeft(of, words?.retryAfterMs)
  if (!words) return null
  const data = of?.data ?? null
  const can = { reload: () => location.reload(), ...(me.kind === 'guest' ? { signIn: () => setLogin(true) } : {}), ...on }
  const ways = words.ways.filter(({ id }) => can[id]), long = left > 3_600_000
  return (
    <div className="mlf-trouble" role="alert">
      <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 14c2.600 0 3.200-5 5.600-5s2.800 9 5.400 9" /><path d="M20 14h5" data-faint="" /><path d="M14 18c1.400 0 2-1.200 2.600-2.600" data-faint="" /></svg>
      <div>
        <h3 className="text-h3">{words.title}</h3>
        <p>{words.say}{long ? ` There is new time ${until(left)}.` : ''}</p>
        {(ways.length > 0 || actions.length > 0) && (
          <div className="mlf-acts">
            {ways.map(({ id, label }, i) => {
              const wait = id === 'retry' && left
              return long && id === 'retry' ? null : <Button key={id} variant={i === 0 && !wait && !quiet ? 'primary' : 'secondary'} disabled={Boolean(wait)} onClick={() => can[id](data)}>{wait ? `${label} ${until(left)}` : label}</Button>
            })}
            {actions.map((a) => <Button key={a.label} variant={ways.length || quiet ? 'secondary' : 'primary'} onClick={a.do}>{a.label}</Button>)}
          </div>
        )}
      </div>
      {login && <Suspense fallback={null}><Window view="login" onClose={() => setLogin(false)} /></Suspense>}
    </div>
  )
}
