// When there is no answer: what happened, and what can be done about it.
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '../ui'
import { hrefFor, toolOf } from './tools'
import { inTime } from './say'

const TIPS = {
  ipwho: 'It may be an address that is not handed out yet.', bgpview: 'Nobody holds that network number.', peeringdb: 'Many networks never sign up there, small ones above all.',
  rdap: 'It is either free, or its country does not answer such questions.', mxrecords: 'There is no domain of that name.',
  otx: 'Check whether it is typed right, or tell it what it is under “Read it as”.', urlscan: 'Nobody has had this site scanned in public lately.',
  genderize: 'It has never met this name.', agify: 'It has never met this name.', nationalize: 'It has never met this name.',
  binlist: 'Cards of small banks and new series are often missing.', coingecko: 'Type the full name of the coin, not its short form: bitcoin, not BTC.', exchangerate: 'The European Central Bank sets rates for about 30 currencies, like USD, EUR or INR.',
  fdic: 'Only banks insured in the United States are listed. Try one word of the name.', wikipedia: 'Type the title of the article as it is written there, in English.', wikidata: 'Try fewer words, or the English name.',
  openlibrary: 'New and very old books are often missing. The other ISBN of the same book may work.', urban: 'Nobody has explained that word yet.', nominatim: 'Try it without the house number, or add the town.',
  waqi: 'Type the city on its own, in English.', 'github-user': 'Names on GitHub have letters, digits and hyphens only.', 'github-repo': 'It was deleted, renamed, or is not public.',
}

function words(kind, tool, inputs, error) {
  const who = tool.by?.[0].split(',')[0] || tool.title
  const asked = tool.fields.filter((f) => f.path && inputs[f.key]).map((f) => inputs[f.key]).join(tool.id === 'github-repo' ? '/' : ', ') || Object.values(inputs)[0]
  const back = inTime(error.wait)
  switch (kind) {
    case 'limit': return tool.names
      ? ['No more names today', `${who} looks up about ten names a day for each internet connection. The ten of this site are used up, and yours too. ${back ? `It answers again ${back}.` : 'It starts again at midnight UTC.'}`]
      : [`Too many questions for ${who}`, `${tool.limit?.[0] || 'It limits how often it can be asked.'} ${back ? `Try again ${back}.` : tool.limit?.[1] || 'Wait a minute, then try again.'}`]
    case 'none': return [asked ? `Nothing found for “${asked}”` : 'Nothing found', TIPS[tool.id] || 'Check the spelling, or try another one.']
    case 'wrong': return [`${who} cannot read that`, error.message && !/^wrong$/.test(error.message) ? error.message : 'Check what you typed.']
    case 'key': return ['Not switched on', `This site has no access to ${who} at the moment.`]
    case 'offline': return ['You are offline', 'The lookup runs as soon as you are connected again and press the button.']
    case 'server': return ['Our server does not answer', 'All lookups go through it. It is usually back within a minute.']
    default: return [`${who} is not answering`, 'The source is slow or down. That mostly passes within a few minutes.']
  }
}

export default function Trouble({ error, tool, inputs, onRetry, others = [] }) {
  const kind = error.kind || 'down'
  const [title, text] = words(kind, tool, inputs, error)
  const instead = kind === 'wrong' ? [] : others.map(({ id, inputs: i }) => ({ tool: toolOf(id), inputs: i })).filter((o) => o.tool).slice(0, 2)
  const again = ['limit', 'down', 'server', 'offline'].includes(kind)
  return (
    <div role="alert" className="mo-rise">
      <h2 className="text-balance text-[clamp(1.5rem,1.1rem+1.6vw,2.25rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink-1 [overflow-wrap:anywhere]">{title}</h2>
      <p className="mt-4 max-w-xl text-pretty text-[17px] leading-relaxed text-ink-2">{text}</p>
      {(again || instead.length > 0) && (
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
          {again && <Button variant={error.wait > 600 ? 'secondary' : 'primary'} onClick={onRetry} className="!min-h-[3rem] !rounded-2xl !px-6 !text-body !font-semibold">Try again</Button>}
          {instead.map((o) => <Link key={o.tool.id} to={hrefFor(o.tool.id, o.inputs)} className="rep-out">{o.tool.names ? o.tool.title : `Ask ${o.tool.by[0].split(',')[0]}`}<ArrowRight aria-hidden size={18} /></Link>)}
        </div>
      )}
    </div>
  )
}
