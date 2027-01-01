// Two ways to ask the database: in plain English, which a model turns into SQL, or with SQL
// itself. The server lets only questions through (SELECT), nothing can be changed from here.
import { useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import { adminDbAsk, adminDbQuery } from '../../../api/ai'
import Copy from '../care/Copy'
import { Button } from '../../ui'
import Result, { chartLine, withoutChartLine } from './Result'

/** One question at a time; an answer that comes after the table was changed is dropped. */
export function useQuestion(ask) {
  const [state, setState] = useState({ busy: false, result: null, error: null }), turn = useRef(0)
  useEffect(() => () => { turn.current = -1 }, [])
  const run = async (...what) => {
    const mine = ++turn.current
    setState({ busy: true, result: null, error: null })
    const { data, error, status } = await ask(...what)
    if (turn.current === mine) setState({ busy: false, result: error ? null : data, error: error ? { message: error, data, status } : null })
  }
  return [state, run]
}
export const askEnglish = (question, table) => adminDbAsk(question, { table })
export const askSql = (sql) => adminDbQuery(withoutChartLine(sql))

/** The answer comes below the field; on a phone that is below the edge of the window. */
function Answer({ there, children }) {
  const box = useRef(null)
  useEffect(() => { if (there) box.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }) }, [there])
  return <div ref={box} aria-live="polite">{children}</div>
}
const onKey = (go) => (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go() } }

function Sql({ sql, onEdit }) {
  return <div className="db-sql"><Copy line={sql} /><Button variant="secondary" onClick={() => onEdit(sql)}>Change it</Button></div>
}

export function English({ table, question, setQuestion, state: { busy, result, error }, run, onEdit }) {
  const go = () => { if (question.trim() && !busy) run(question.trim(), table) }
  return (
    <div className="db-ask">
      <div className="pt-pad">
        <Input.TextArea aria-label={`Ask about ${table}`} rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={onKey(go)} placeholder="How many were finished in the last 7 days?" />
        <div className="db-go"><p>It looks only at {table}.</p><Button variant="primary" size="large" loading={busy} disabled={!question.trim()} onClick={go}>{busy ? 'Asking' : 'Ask'}</Button></div>
      </div>
      <Answer there={result ?? error}>
        {error && <div role="alert" className="pt-pad db-refused"><p>{error.message}</p>{error.data?.explanation && <p>{error.data.explanation}</p>}{error.data?.generatedSql && <><h4>This wasn't run</h4><Sql sql={error.data.generatedSql} onEdit={onEdit} /></>}</div>}
        {result && <><div className="pt-pad db-said">{result.explanation && <p>{result.explanation}</p>}<Sql sql={result.generatedSql} onEdit={onEdit} /></div><Result result={result} chart={result.chart} /></>}
      </Answer>
    </div>
  )
}

export function Sqlite({ table, sql, setSql, state: { busy, result, error }, run }) {
  const ran = useRef(sql), go = () => { if (sql.trim() && !busy) { ran.current = sql; run(sql) } }
  return (
    <div className="db-ask">
      <div className="pt-pad">
        <Input.TextArea aria-label="SQL" className="db-code" rows={5} spellCheck={false} autoCapitalize="off" value={sql} onChange={(e) => setSql(e.target.value)} onKeyDown={onKey(go)} placeholder={`SELECT * FROM ${table} LIMIT 100`} />
        <div className="db-go">
          <details><summary>With a chart</summary><p>Write a first line like this, with names of your columns. It can be bar, line, area, pie or scatter.</p><code>-- chart:bar xKey=day yKeys=n</code></details>
          <Button variant="primary" size="large" loading={busy} disabled={!sql.trim()} onClick={go}>{busy ? 'Running' : 'Run'}</Button>
        </div>
      </div>
      <Answer there={result ?? error}>
        {error && <div role="alert" className="pt-pad db-refused"><p>{error.message}</p></div>}
        {result && <Result result={result} chart={chartLine(ran.current)} />}
      </Answer>
    </div>
  )
}
