// The approaches of a problem, one tab each: the idea, the drawing beside the code
// that belongs to each step, why it is right and what it costs. The texts of all of
// them are in the page, only the drawing and the code belong to the open one.
import { useMemo, useState } from 'react'
import { Download, Pencil, Shuffle } from 'lucide-react'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { LANGUAGES, languageOf, withoutMarks } from '../code/languages.js'
import { canBuild, program } from '../code/programs.js'
import { dice, problemWith } from '../code/values.js'
import { MOST_STEPS, runSteps } from '../scene/run.js'
import { spell } from '../scene/words'
import CodeView, { CodeStrip } from './CodeView'
import Fields, { readAll, typedAll } from './OwnTests'
import { CopyButton, saveFile } from './Panel'
import Rich, { Paragraphs } from './Rich'
import Stage from './Stage'
import { usePlayer } from './usePlayer'

function Workbench({ problem, way, lang, onLang, onOpen }) {
  const { call, examples } = problem
  const [chosen, setChosen] = useState({ key: '0', input: examples[0].in })
  const [texts, setTexts] = useState(() => typedAll(call, examples[0].in)), [wrong, setWrong] = useState(null)
  const { frames, answer } = useMemo(() => runSteps(way, chosen.input), [way, chosen.input])
  const player = usePlayer(frames, { auto: true })
  const shown = way.code[lang] ? lang : Object.keys(way.code)[0]
  const { text, lines } = useMemo(() => withoutMarks(way.code[shown]), [way, shown])
  const sets = useMemo(() => frames.map((f) => [...new Set([f.at].flat().flatMap((n) => lines[n] ?? []))].sort((a, b) => a - b)), [frames, lines]), lit = sets[player.i]
  const drawable = useMemo(() => examples.map((e, i) => [e, i]).filter(([e]) => !problemWith(call, e.in)), [examples, call])

  const take = (key, input) => { setChosen({ key, input }); setTexts(typedAll(call, input)); setWrong(null) }
  const own = () => {
    const { input, ...no } = readAll(call, texts, true)
    if (!input) { setWrong(no); return }
    const { tooLong, error } = runSteps(way, input)
    if (tooLong || error) setWrong({ wrong: tooLong ? `That takes more than ${MOST_STEPS} steps to show. Take a smaller input.` : 'This input cannot be drawn. Take another one.' })
    else { setChosen({ key: 'own', input }); setWrong(null) }
  }
  const file = () => (canBuild(shown) ? program(shown, problem, text, examples.map((e) => e.in), { wants: examples.map((e) => e.out) }) : text)

  return (
    <div className="alg-bench">
      <div className="alg-both">
        <div className="alg-left">
          <Stage player={player} views={way.views} sticky strip={<CodeStrip code={text} lang={shown} lit={lit} sets={sets} />} />
          <p className="alg-answer" data-on={player.i === player.last || undefined}>Answer <b>{spell(answer)}</b></p>
        </div>
        <div className="alg-right">
          <div className="alg-bar"><CategoryRail label="Language of the code" options={LANGUAGES.filter((l) => way.code[l.id]).map((l) => ({ key: l.id, label: l.name }))} value={shown} onChange={onLang} small /></div>
          <CodeView code={text} lang={shown} lit={lit} label={`${way.name} in ${languageOf(shown).name}`} />
          <div className="alg-tools">
            <CopyButton text={() => text} />
            <Button className="!min-h-[44px]" icon={<Download size={17} />} onClick={() => saveFile(`${shown === 'java' ? 'Main' : `${problem.slug}-${way.id}`}.${languageOf(shown).ext}`, file())} title="A file that runs the samples">Download</Button>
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

export default function Solutions({ problem, at, onWay, lang, onLang, onOpen }) {
  const { approaches } = problem
  return (
    <>
      <div className="alg-compare">
        <table>
          <thead><tr><th scope="col">Approach</th><th scope="col">Time</th><th scope="col">Space</th><th scope="col">When to use it</th></tr></thead>
          <tbody>{approaches.map((a) => <tr key={a.id} data-on={a === at || undefined}><th scope="row"><Button variant="bare" className="alg-pick" onClick={() => onWay(a.id)}>{a.name}</Button></th><td><code>{a.time}</code></td><td><code>{a.space}</code></td><td className="alg-use"><Rich>{a.use}</Rich></td></tr>)}</tbody>
        </table>
      </div>
      <div className="alg-bar alg-ways"><CategoryRail kind="tabs" label="Approaches" panelId="approach" options={approaches.map((a) => ({ key: a.id, label: a.name }))} value={at.id} onChange={onWay} /></div>
      <div id="approach" role="tabpanel" aria-label={at.name}>
        {approaches.map((a) => (
          <article key={a.id} hidden={a !== at}>
            <h3 className="alg-way"><span>{a.name}</span><code>{a.time} time, {a.space} space</code></h3>
            <div className="topic-prose alg-idea"><Paragraphs of={a.idea} /></div>
            {a === at && <Workbench problem={problem} way={a} lang={lang} onLang={onLang} onOpen={onOpen} />}
            <div className="alg-why">
              <section><h4>Why it is right</h4><div className="topic-prose"><Paragraphs of={a.right} /></div></section>
              <section><h4>What it costs</h4><div className="topic-prose"><Paragraphs of={a.cost} /></div></section>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
