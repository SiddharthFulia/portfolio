// VoiceCloneAnalysis — how the recording, its cleaned version and the cloned
// voice compare. Reads the `analysis` JSON the worker writes for every XTTS job
// (audio_jobs.analysis or deepfake_jobs.analysis, a TEXT column). The recording
// can be played here; the result has its player above.
import Player from './studio/Player'

const seconds = (s) => (typeof s === 'number' ? `${s.toFixed(1)} s` : null)
const loudness = (db) => (typeof db === 'number' ? `${db.toFixed(1)} dB` : null)
const hertz = (n) => (typeof n === 'number' ? `${n} Hz` : null)
const kilo = (n) => (typeof n === 'number' ? `${(n / 1000).toFixed(1)} kHz` : null)

const ROWS = [
  ['Length', (d) => seconds(d.duration_s)],
  ['Loudness', (d) => loudness(d.rms_db)],
  ['Strongest tone', (d) => hertz(d.peak_freq_hz)],
  ['Sample rate', (d) => kilo(d.sample_rate)],
]

export default function VoiceCloneAnalysis({ analysis, referenceUrl }) {
  if (!analysis) return null
  // The worker writes a JSON string; the BE passes it through unchanged
  // so the row's `analysis` field is `string` at this point. Parse safely.
  let data = analysis
  if (typeof analysis === 'string') {
    try { data = JSON.parse(analysis) } catch { return null }
  }
  if (!data) return null
  const cleaned = data.reference_cleaned
  const columns = [
    ['Recording', data.reference || {}],
    ...(cleaned ? [['Cleaned', cleaned]] : []),
    ['Result', data.output || {}],
  ]
  const facts = [
    typeof data.words === 'number' && `${data.words} words`,
    typeof data.words_per_sec === 'number' && `${data.words_per_sec} words a second`,
    data.chunks > 1 && `spoken in ${data.chunks} parts`,
    data.language_used && `language ${data.language_used}`,
    data.rvc === 'applied' && 'sung to your melody',
    data.rvc === 'skipped' && 'spoken, without a melody',
  ].filter(Boolean).join(', ')

  return (
    <section className="mt-8">
      <h3 className="text-xl font-semibold tracking-tight text-ink-1">How close is it?</h3>
      {facts && <p className="mt-1 text-sm leading-relaxed text-ink-2 first-letter:uppercase">{facts}.</p>}
      {data.script_mismatch_warning && (
        <p className="mt-3 rounded-2xl bg-accent/10 px-4 py-3 text-sm leading-relaxed text-ink-1">{data.script_mismatch_warning}</p>
      )}
      <table className="mt-4 w-full text-left text-[15px] tabular-nums">
        <thead>
          <tr className="border-b border-line-strong">
            <td />
            {columns.map(([name]) => <th key={name} scope="col" className="py-2.5 pl-3 text-right text-sm font-semibold text-ink-1">{name}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {ROWS.map(([name, read]) => (
            <tr key={name}>
              <th scope="row" className="py-2.5 text-sm font-normal text-ink-2">{name}</th>
              {columns.map(([key, d]) => <td key={key} className="py-2.5 pl-3 text-right text-ink-1">{read(d) || 'not measured'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {!cleaned && (
        <p className="mt-3 text-sm leading-relaxed text-ink-2">
          The recording was used as it is{data.preprocess?.preprocess_error ? `: ${data.preprocess.preprocess_error.slice(0, 80)}` : '.'}
        </p>
      )}
      {referenceUrl && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold text-ink-1">Your recording</p>
          <Player src={referenceUrl} label="your recording" />
        </div>
      )}
    </section>
  )
}
