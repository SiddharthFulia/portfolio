// The approaches of a problem, in two forms made of the same pieces.
//
//   Solutions   the page to read: each with its idea, the drawing beside the code that
//               belongs to each step, why it is right and what it costs. The texts of
//               all of them are in the page, drawing and code belong to the open one
//   Walk        the left half of the desk: the drawing as high as the pane, its buttons
//               always in the same place. The code stands in the right half (Given)
//   Why         the texts beside it
//
// What is shown, which step and which input (`useWalk`) belongs to the page, so that
// drawing and code can stand in two halves and go together.
import { memo, useMemo, useRef, useState } from 'react'
import { Columns2, Download, Pencil, Shuffle, SlidersHorizontal } from 'lucide-react'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { LANGUAGES, languageOf, withoutMarks } from '../code/languages.js'
import { savedFile } from '../code/save.js'
import { dice, problemWith } from '../code/values.js'
import { MOST_STEPS, runSteps } from '../scene/run.js'
import { spell } from '../scene/words'
import CodeView, { CodeStrip } from './CodeView'
import Fields, { readAll, typedAll } from './OwnTests'
import { CopyButton, saveFile } from './files'
import LangPicker from './LangPicker'
import Rich, { Paragraphs } from './Rich'
import Stage from './Stage'
import Tabs from './Tabs'
import { usePlayer } from './usePlayer'

const NOTHING = { frames: [{ say: '', vars: {}, views: {} }] }

/** The steps of an approach with an input, the code that belongs to them and the player. Nothing is worked out before `on`. */
export function useWalk(problem, way, lang, on) {
  const { call, examples } = problem
  const [chosen, setChosen] = useState({ key: '0', input: examples[0].in })
  const [texts, setTexts] = useState(() => typedAll(call, examples[0].in)), [wrong, setWrong] = useState(null)
  // An input that one approach can show may take another one too many steps.
  const { frames, answer, key } = useMemo(() => {
    if (!on) return NOTHING
    const ran = runSteps(way, chosen.input)
    return ran.tooLong || ran.error ? { ...runSteps(way, examples[0].in), key: '0' } : { ...ran, key: chosen.key }
  }, [way, chosen, on, examples])
  const player = usePlayer(frames, { auto: true, of: way.id })
  const shown = way.code[lang] ? lang : Object.keys(way.code)[0]
  const { text, lines } = useMemo(() => withoutMarks(way.code[shown]), [way, shown])
  const sets = useMemo(() => frames.map((f) => [...new Set([f.at].flat().flatMap((n) => lines[n] ?? []))].sort((a, b) => a - b)), [frames, lines])
  const drawable = useMemo(() => examples.map((e, i) => [e, i]).filter(([e]) => !problemWith(call, e.in)), [examples, call])

  const take = (k, input) => { setChosen({ key: k, input }); setTexts(typedAll(call, input)); setWrong(null) }
  /** Draws what stands in the fields. Says whether it could. */
  const own = () => {
    const { input, ...no } = readAll(call, texts, true)
    if (!input) { setWrong(no); return false }
    const { tooLong, error } = runSteps(way, input)
    if (tooLong || error) { setWrong({ wrong: tooLong ? `That takes more than ${MOST_STEPS} steps to show. Take a smaller input.` : 'This input cannot be drawn. Take another one.' }); return false }
    setChosen({ key: 'own', input }); setWrong(null)
    return true
  }

const inputName = (key) => (/^\d+$/.test(key) ? `Sample ${+key + 1}` : key === 'random' ? 'Random' : 'Your own')
function InputOf({ walk, onDone }) {
  const { problem, key, drawable, texts, wrong, take, own, random, type } = walk
  return (
    <div className="alg-bench">
      <div className="alg-both">
        <div className="alg-left">
          <Stage player={player} views={way.views} strip={<CodeStrip code={text} lang={shown} lit={lit} sets={sets} />} />
          <p className="alg-answer" data-on={player.i === player.last || undefined}>Answer <b>{spell(answer)}</b></p>
        </div>
        <div className="alg-right">
          <div className="alg-bar"><CategoryRail label="Language of the code" options={LANGUAGES.filter((l) => way.code[l.id]).map((l) => ({ key: l.id, label: l.name }))} value={shown} onChange={onLang} small /></div>
          <CodeView code={text} lang={shown} lit={lit} label={`${way.name} in ${languageOf(shown).name}`} />
          <div className="alg-tools">
            <CopyButton text={() => text} />
            <Button className="!min-h-[44px]" icon={<Download size={17} />} onClick={async () => saveFile(`${shown === 'java' ? 'Main' : `${problem.slug}-${way.id}`}.${languageOf(shown).ext}`, await savedFile(shown, problem, text))} title="A file that runs the samples">Download</Button>
            {languageOf(shown).runs && <Button className="!min-h-[44px]" icon={<Pencil size={16} />} onClick={() => onOpen(text, shown)}>Open in the editor</Button>}
          </div>
        </div>
      </div>
      <div className="alg-input">
        <h4>Input of the drawing</h4>
        <CategoryRail
          label="Input of the drawing" small value={chosen.key} options={[...drawable.map(([, i]) => ({ key: String(i), label: `Sample ${i + 1}` })), ...(chosen.key === 'random' ? [{ key: 'random', label: 'Random' }] : []), ...(chosen.key === 'own' ? [{ key: 'own', label: 'Your own' }] : [])]}
          onChange={(k) => /^\d+$/.test(k) && take(k, examples[+k].in)}
        />
        <Fields problem={problem} texts={texts} onChange={(t) => { setTexts(t); setWrong(null) }} wrong={wrong} onEnter={own}>
          <div className="alg-tools"><Button htmlType="submit" className="!min-h-[48px]">Show this</Button><Button className="!min-h-[48px]" icon={<Shuffle size={17} />} onClick={() => take('random', problem.random(dice(1 + Math.floor(Math.random() * 1e6))))}>Random</Button></div>
        </Fields>
      </div>
    </div>
  )
}

const names = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0])
/** Right, but not fast enough everywhere: said where somebody could hand it in. */
function Slow({ problem, way }) {
  const langs = useMemo(() => slowIn(problem, way.id), [problem, way])
  return langs.length > 0 && <p className="alg-slow">Right, but too slow for the largest tests{langs.length < 4 && ` in ${names(langs.map((l) => languageOf(l).name))}`}.</p>
}

const fileOf = async ({ problem, way, shown, text }) => {
  const { canBuild, program } = await import('../code/programs.js'), { examples } = problem
  saveFile(`${shown === 'java' ? 'Main' : `${problem.slug}-${way.id}`}.${languageOf(shown).ext}`, canBuild(shown) ? program(shown, problem, text, examples.map((e) => e.in), { wants: examples.map((e) => e.out) }) : text)
}
const langsOf = (way) => LANGUAGES.filter((l) => way.code[l.id])
const Code = ({ walk }) => <CodeView code={walk.text} lang={walk.shown} lit={walk.lit} label={`${walk.way.name} in ${languageOf(walk.shown).name}`} />
const Save = ({ walk }) => (
  <>
    <CopyButton key={walk.text} text={() => walk.text} />
    <Button className="!min-h-[44px]" icon={<Download size={17} />} onClick={() => fileOf(walk)} title="A file that runs the samples">Download</Button>
  </>
)

export const Compare = memo(function Compare({ problem, at, onWay }) {
  return (
    <div className="alg-compare">
      <table>
        <thead><tr><th scope="col">Approach</th><th scope="col">Time</th><th scope="col">Space</th><th scope="col">When to use it</th></tr></thead>
        <tbody>{problem.approaches.map((a) => <tr key={a.id} data-on={a === at || undefined}><th scope="row"><Button variant="bare" className="alg-pick" onClick={() => onWay(a.id)}>{a.name}</Button></th><td><code>{a.time}</code></td><td><code>{a.space}</code></td><td className="alg-use"><Rich>{a.use}</Rich></td></tr>)}</tbody>
      </table>
    </div>
  )
})
const Reasons = ({ way }) => (
  <div className="alg-why">
    <section><h4>Why it is right</h4><div className="topic-prose"><Paragraphs of={way.right} /></div></section>
    <section><h4>What it costs</h4><div className="topic-prose"><Paragraphs of={way.cost} /></div></section>
  </div>
)

export default function Solutions({ problem, at, onWay, onLang, onOpen, walk }) {
  const { approaches } = problem
  return (
    <>
      <Compare problem={problem} at={at} onWay={onWay} />
      <div className="alg-bar alg-ways"><CategoryRail kind="tabs" label="Approaches" panelId="approach" options={approaches.map((a) => ({ key: a.id, label: a.name }))} value={at.id} onChange={onWay} /></div>
      <div id="approach" role="tabpanel" aria-label={at.name}>
        {approaches.map((a) => (
          <article key={a.id} hidden={a !== at}>
            <h3 className="alg-way"><span>{a.name}</span><code>{a.time} time, {a.space} space</code></h3>
            <div className="topic-prose alg-idea"><Paragraphs of={a.idea} /></div>
            <Slow problem={problem} way={a} />
            {a === at && (
              <div className="alg-bench">
                <div className="alg-both">
                  <div className="alg-left">
                    <Stage player={walk.player} views={a.views} strip={<CodeStrip code={walk.text} lang={walk.shown} lit={walk.lit} sets={walk.sets} />} />
                    <p className="alg-answer" data-on={walk.player.i === walk.player.last || undefined}>Answer <b>{spell(walk.answer)}</b></p>
                  </div>
                  <div className="alg-right">
                    <div className="alg-bar"><CategoryRail label="Language of the code" options={langsOf(a).map((l) => ({ key: l.id, label: l.name }))} value={walk.shown} onChange={onLang} small /></div>
                    <Code walk={walk} />
                    <div className="alg-tools">
                      <Save walk={walk} />
                      {languageOf(walk.shown).runs && <Button className="!min-h-[44px]" icon={<Pencil size={16} />} onClick={() => onOpen(walk.text, walk.shown)}>Open in the editor</Button>}
                    </div>
                  </div>
                </div>
                <div className="alg-input"><h4>Input of the drawing</h4><InputOf walk={walk} /></div>
              </div>
            )}
            <Reasons way={a} />
          </article>
        ))}
      </div>
    </>
  )
}

/* ── In the two halves of the desk ── */
// The cost under each name, so that they can be compared before one is chosen.
const waysOf = ({ approaches }) => approaches.map((a) => ({ key: a.id, label: a.name, title: `${a.name}: ${a.time} time, ${a.space} space`, under: a.time }))

/** The left half. `code`: the code of the solution in the place of the drawing, when one's own code stands in the right half. */
export function Walk({ problem, at, onWay, walk, code, onCode }) {
  const [open, setOpen] = useState(false), answer = useMemo(() => spell(walk.answer), [walk.answer]), box = useRef(null)
  const close = () => { setOpen(false); box.current.querySelector('.alg-with').focus({ preventScroll: true }) }
  // Escape closes the sheet before it leaves the full window.
  const onKeyDown = (e) => { if (e.key === 'Escape' && open) { e.preventDefault(); close() } }
  return (
    <div ref={box} className="alg-walk" onKeyDown={onKeyDown}>
      <div className="alg-choose">
        <Tabs label="Approaches" options={waysOf(problem)} value={at.id} onChange={onWay} panel={() => 'approach'} />
        {onCode && <Button variant="subtle" className="!min-h-[44px] !px-3" onClick={() => onCode(!code)}>{code ? 'Picture' : 'Code'}</Button>}
        <Button variant="subtle" className="alg-with !min-h-[44px] !px-3" icon={<SlidersHorizontal size={17} />} aria-expanded={open} title="Another input for the drawing" onClick={() => setOpen(!open)}><span className="sr-only">Input of the drawing: </span><span>{inputName(walk.key)}</span></Button>
      </div>
      <div id="approach" role="tabpanel" aria-label={at.name} className="alg-scene">
        <Stage fill player={walk.player} views={at.views} answer={answer} instead={code ? <Code walk={walk} /> : undefined} />
        {open && <div className="alg-slip" data-lenis-prevent role="group" aria-label="Input of the drawing"><InputOf walk={walk} onDone={close} /></div>}
      </div>
    </div>
  )
}

/** The right half: the code of the solution, the lines of the step lit. */
export function Given({ at, walk, lead, onLang, onOpen, onBeside }) {
  return (
    <div className="alg-panel alg-given">
      <div className="alg-bar">
        <div className="alg-tools">{lead}<LangPicker lang={walk.shown} langs={langsOf(at)} onLang={onLang} label="Language of the code" /></div>
        <div className="alg-tools alg-small"><Save walk={walk} /></div>
      </div>
      <Code walk={walk} />
      <div className="alg-go">
        <Slow problem={walk.problem} way={at} />
        <Button className="!min-h-[48px]" icon={<Columns2 size={17} />} onClick={onBeside}>Beside my code</Button>
        {languageOf(walk.shown).runs && <Button className="!min-h-[48px]" icon={<Pencil size={16} />} onClick={() => onOpen(walk.text, walk.shown)}>Open in the editor</Button>}
      </div>
    </div>
  )
}

/** The texts of the approaches, for the tab beside the drawing. */
export function Why({ problem, at, onWay }) {
  return (
    <>
      <Tabs label="Approaches" options={waysOf(problem)} value={at.id} onChange={onWay} panel={() => 'reasons'} />
      <div id="reasons" role="tabpanel" aria-label={at.name}>
        {problem.approaches.map((a) => (
          <article key={a.id} hidden={a !== at}>
            <h3 className="alg-way"><span>{a.name}</span><code>{a.time} time, {a.space} space</code></h3>
            <div className="topic-prose alg-idea"><Paragraphs of={a.idea} /></div>
            <Slow problem={problem} way={a} />
            <Reasons way={a} />
          </article>
        ))}
      </div>
    </>
  )
}
