// Articles, facts, books and slang.
import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { hrefFor } from '../tools'
import { OutsidePicture } from '../../ui'
import { Extra, Spine } from '../pictures'
import { many, shortDay } from '../say'
import { B, Fact, Facts, Lead, Note, Out, Part, Rows } from './parts'

export function WikiReport({ data: d, brief }) {
  const several = d.type === 'disambiguation'
  const [noPicture, setNoPicture] = useState(false)
  const pic = noPicture ? null : d.thumbnail
  return (
    <>
      <div className={pic ? 'grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] md:gap-10' : ''}>
        <div className="min-w-0 space-y-6">
          <Lead verdict={several ? 'This name stands for several things' : null} tone="warn">
            <B>{d.title}</B>{d.description && !several && <>, {d.description.replace(/^[A-Z](?=[a-z]+ [a-z])/, (c) => (/^(English|French|German|American|British|Italian|Indian|Spanish|Greek|Roman|Chinese|Japanese|Russian|European|African|Asian|Dutch|Swedish|Irish|Scottish|Canadian|Australian|Austrian|Swiss|Polish|Turkish|Danish|Norwegian|Finnish)/.test(d.description) ? c : c.toLowerCase()))}</>}
          </Lead>
          <p className={`max-w-2xl text-pretty text-[17px] leading-[1.7] text-ink-2 ${brief ? 'line-clamp-5' : ''}`}>{d.extract}</p>
          <Out href={d.content_urls?.desktop?.page}>{several ? 'See all meanings on Wikipedia' : 'Read the article'}</Out>
        </div>
        {pic && <Extra src={pic.source} alt={d.title} width={pic.width} height={pic.height} wait={8000} onGone={() => setNoPicture(true)} className="[&[data-op=up]]:bg-white order-first object-cover object-top max-h-[26rem] w-full max-w-xs rounded-2xl md:order-none" />}
      </div>
      <Facts>
        <Fact label="The facts" to={hrefFor('wikidata', { query: d.title })}>On Wikidata</Fact>
        <Fact label="Place" to={d.coordinates && hrefFor('open-meteo', { lat: d.coordinates.lat.toFixed(4), lng: d.coordinates.lon.toFixed(4) })}>{d.coordinates && 'The weather there'}</Fact>
        <Fact label="Last edited">{shortDay(d.timestamp)}</Fact>
      </Facts>
    </>
  )
}

export function WikidataReport({ data, inputs, brief }) {
  const list = data.search
  const [top] = list
  const name = (e) => e.label || e.display?.label?.value || e.id
  const about = (e) => e.description || e.display?.description?.value
  return (
    <>
      <Lead><B>{name(top)}</B>{about(top) ? <>: {about(top)}</> : ' has an entry without a description'}.</Lead>
      <Part title={list.length === 1 ? 'The entry' : `${many(list.length, 'entry', 'entries')} for “${inputs.query}”`} aside="Every entry has a number that is the same in all languages">
        <Rows
          list={list} brief={brief} unit={['entry', 'entries']}
          render={(e) => (
            <li key={e.id} className="flex items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-body font-medium text-ink-1">{name(e)}</p>
                <p className="mt-0.5 text-body text-ink-2">{about(e) || 'No description yet'}</p>
              </div>
              <Out href={`https://www.wikidata.org/wiki/${e.id}`}>{e.id}</Out>
            </li>
          )}
        />
      </Part>
      {!brief && <Facts><Fact label="The article" to={hrefFor('wikipedia', { query: name(top) })}>On Wikipedia</Fact></Facts>}
    </>
  )
}

const names = (list) => (list || []).map((x) => x.name || x).filter(Boolean)
const secure = (url) => url?.replace(/^http:/, 'https:')

export function BookReport({ data }) {
  const b = Object.values(data)[0]
  const authors = names(b.authors)
  const start = b.excerpts?.find((e) => e.first_sentence)?.text
  return (
    <>
      <div className="grid gap-8 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-10">
        <OutsidePicture src={b.cover?.large} alt={`Cover of ${b.title}`} fallback={<Spine title={b.title} by={authors[0]} />} className="aspect-[2/3] w-44 object-cover rounded-l-sm rounded-r-xl shadow-[0_24px_48px_-20px_rgb(0_0_0/0.6)] sm:w-full" />
        <div className="min-w-0 space-y-6">
          <Lead><B>{b.title}</B>{authors.length > 0 && <> by <B>{new Intl.ListFormat('en').format(authors)}</B></>}.</Lead>
          {b.subtitle && <Note>{b.subtitle}</Note>}
          {start && <figure><blockquote className="serif-accent text-2xl leading-snug text-ink-1">“{start}”</blockquote><figcaption className="mt-2 text-sm text-ink-2">The first sentence</figcaption></figure>}
          <Out href={secure(b.url)}>Open on Open Library</Out>
        </div>
      </div>
      <Facts>
        <Fact label="Published">{b.publish_date}</Fact>
        <Fact label="Publisher">{names(b.publishers).join(', ')}</Fact>
        <Fact label="Length">{b.number_of_pages && many(b.number_of_pages, 'page')}</Fact>
        <Fact label="Author" to={authors[0] && hrefFor('wikipedia', { query: authors[0] })}>{authors[0]}</Fact>
        <Fact label="Set in">{[...names(b.subject_places), ...names(b.subject_times)].slice(0, 4).join(', ')}</Fact>
        <Fact label="Who is in it">{names(b.subject_people).slice(0, 6).join(', ')}</Fact>
        <Fact label="About">{names(b.subjects).slice(0, 8).join(', ')}</Fact>
        <Fact label="ISBN">{[...(b.identifiers?.isbn_13 || []), ...(b.identifiers?.isbn_10 || [])].join(', ')}</Fact>
      </Facts>
    </>
  )
}

/* [Words] in brackets are other entries of the dictionary: each is a lookup. */
const Slang = ({ text = '' }) => text.replace(/\r/g, '').split(/(\[[^\]\n]+\])/).map((bit, i) => (/^\[/.test(bit)
  ? <Link key={i} to={hrefFor('urban', { term: bit.slice(1, -1) })} className="rep-word">{bit.slice(1, -1)}</Link>
  : <Fragment key={i}>{bit}</Fragment>))

export function SlangReport({ data, brief }) {
  const list = [...data.list].sort((a, b) => b.thumbs_up - b.thumbs_down - a.thumbs_up + a.thumbs_down)
  const word = list[0].word
  return (
    <>
      <Lead><B>{word}</B> means <B>{list.length === 1 ? 'one thing' : `${list.length} things`}</B>, if you ask the people who say it.</Lead>
      <Rows
        list={list} brief={brief} step={4} unit={['meaning', 'meanings']}
        render={(d) => (
          <li key={d.defid} className="py-7">
            <p className="max-w-2xl whitespace-pre-line text-pretty text-lg leading-relaxed text-ink-1 [overflow-wrap:anywhere]"><Slang text={d.definition} /></p>
            {d.example && <p className="mt-4 max-w-2xl whitespace-pre-line border-l-2 border-[var(--hue)] pl-4 text-pretty text-body italic leading-relaxed text-ink-2 [overflow-wrap:anywhere]"><Slang text={d.example} /></p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-6"><p className="text-sm text-ink-2">{[d.author?.trim() && `by ${d.author.trim()}`, shortDay(d.written_on)].filter(Boolean).join(' · ')}</p><Out href={d.permalink}>Original</Out></div>
          </li>
        )}
      />
      <Note>Written by anybody who wants to. Some of it is rude, and some of it is made up.</Note>
    </>
  )
}
