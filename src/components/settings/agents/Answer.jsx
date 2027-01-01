// What the System Oracle wrote: markdown with tables and code. A table that is too wide for its
// place becomes a list of cards, and code can be copied.
import { memo, useEffect, useState } from 'react'
import { CheckOutlined, CopyOutlined } from '@ant-design/icons'
import ReactMarkdown from 'react-markdown'
import { notice } from '../../../lib/notice'
import { healTail, parseTable, splitBlocks, splitRow } from '../../swarm/lib/blocks'
import { Button } from '../../ui'

function Code({ lang, children }) {
  const code = String(children ?? '').replace(/\n$/, ''), [copied, setCopied] = useState(false)
  useEffect(() => { if (!copied) return undefined; const t = setTimeout(() => setCopied(false), 1500); return () => clearTimeout(t) }, [copied])
  const copy = () => navigator.clipboard.writeText(code).then(() => setCopied(true), () => notice.error('The browser doesn\'t allow copying here.'))
  return (
    <figure className="or-code">
      <figcaption>{lang || 'Code'}<Button variant="subtle" className="hs-icon" aria-label={copied ? 'Copied' : 'Copy code'} title={copied ? 'Copied' : 'Copy code'} icon={copied ? <CheckOutlined /> : <CopyOutlined />} onClick={copy} /></figcaption>
      <pre tabIndex={0}><code>{code}</code></pre>
    </figure>
  )
}

const PARTS = {
  // A fenced block always ends in a new line and code inside a sentence never holds one; Code brings its own <pre>.
  pre: ({ children }) => children,
  code: ({ className, children }) => (/\n/.test(String(children)) ? <Code lang={/language-(\w+)/.exec(className ?? '')?.[1]}>{children}</Code> : <code>{children}</code>),
  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
}
const Words = memo(function Words({ text }) { return <ReactMarkdown components={PARTS}>{text}</ReactMarkdown> })

const NUMBER = /^[-+~]?[\d.,\s]+(?:%|[A-Za-z]{1,3})?$/, bare = (cell) => cell.replace(/[*_`]/g, '')
const Table = memo(function Table({ text }) {
  const { head, align, rows } = parseTable(text), cells = rows.map(splitRow)
  // Numbers stand on the right, also where the model forgot to say so.
  const right = head.map((_, i) => align[i] === 'right' || (i > 0 && cells.length > 0 && cells.every((row) => !row[i] || NUMBER.test(bare(row[i])))))
  return (
    <div className="or-table" data-many={head.length > 2 || undefined}>
      <table>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col" data-right={right[i] || undefined}><Words text={h} /></th>)}</tr></thead>
        <tbody>{cells.map((row, r) => <tr key={r}>{head.map((h, i) => <td key={i} data-right={right[i] || undefined} data-name={bare(h)}><Words text={row[i] ?? ''} /></td>)}</tr>)}</tbody>
      </table>
    </div>
  )
})

/** `going`: it is still being written, so the last block is closed for now. */
export default function Answer({ text, going = false }) {
  const { blocks } = splitBlocks(text)
  return blocks.map((b, i) => (b.kind === 'table' ? <Table key={b.key} text={b.text} /> : b.kind === 'code' ? <Code key={b.key} lang={b.lang}>{b.text}</Code> : <Words key={b.key} text={going && i === blocks.length - 1 ? healTail(b.text) : b.text} />))
}
