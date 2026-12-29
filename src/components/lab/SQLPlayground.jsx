import { useState, useRef } from 'react'
import { AimOutlined, CheckOutlined, FilterOutlined, GroupOutlined, LinkOutlined, ProfileOutlined, ScissorOutlined, SortAscendingOutlined, TableOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Act, Deck, Label } from './kit'

// ─── Database ────────────────────────────────────────────────────────────────

const DB = {
  employees: [
    { id: 1,  name: 'Alice Johnson',   department: 'Engineering', salary: 95000, age: 30, city: 'San Francisco' },
    { id: 2,  name: 'Bob Smith',       department: 'Marketing',   salary: 72000, age: 35, city: 'New York' },
    { id: 3,  name: 'Carol White',     department: 'Engineering', salary: 110000, age: 28, city: 'Seattle' },
    { id: 4,  name: 'David Lee',       department: 'HR',          salary: 65000, age: 42, city: 'Chicago' },
    { id: 5,  name: 'Emma Davis',      department: 'Engineering', salary: 120000, age: 32, city: 'San Francisco' },
    { id: 6,  name: 'Frank Miller',    department: 'Finance',     salary: 88000, age: 38, city: 'Boston' },
    { id: 7,  name: 'Grace Wilson',    department: 'Marketing',   salary: 76000, age: 27, city: 'Austin' },
    { id: 8,  name: 'Henry Brown',     department: 'Engineering', salary: 105000, age: 45, city: 'Seattle' },
    { id: 9,  name: 'Iris Chen',       department: 'Finance',     salary: 92000, age: 33, city: 'New York' },
    { id: 10, name: 'James Taylor',    department: 'HR',          salary: 61000, age: 29, city: 'Chicago' },
    { id: 11, name: 'Karen Martinez',  department: 'Marketing',   salary: 83000, age: 36, city: 'Los Angeles' },
    { id: 12, name: 'Liam Anderson',   department: 'Engineering', salary: 98000, age: 31, city: 'San Francisco' },
  ],
  departments: [
    { id: 1, name: 'Engineering', budget: 5000000, location: 'San Francisco' },
    { id: 2, name: 'Marketing',   budget: 2000000, location: 'New York' },
    { id: 3, name: 'HR',          budget: 1000000, location: 'Chicago' },
    { id: 4, name: 'Finance',     budget: 3000000, location: 'Boston' },
    { id: 5, name: 'Sales',       budget: 1500000, location: 'Austin' },
  ],
  projects: [
    { id: 1, name: 'Apollo API',        employee_id: 1,  status: 'Active',    deadline: '2026-06-30' },
    { id: 2, name: 'Brand Refresh',     employee_id: 2,  status: 'Active',    deadline: '2026-03-15' },
    { id: 3, name: 'Cloud Migration',   employee_id: 3,  status: 'Completed', deadline: '2025-12-01' },
    { id: 4, name: 'Data Pipeline',     employee_id: 5,  status: 'Active',    deadline: '2026-07-20' },
    { id: 5, name: 'ERP Upgrade',       employee_id: 6,  status: 'On Hold',   deadline: '2026-09-01' },
    { id: 6, name: 'Mobile App',        employee_id: 8,  status: 'Active',    deadline: '2026-05-14' },
    { id: 7, name: 'SEO Campaign',      employee_id: 7,  status: 'Completed', deadline: '2025-11-30' },
    { id: 8, name: 'Security Audit',    employee_id: 12, status: 'Active',    deadline: '2026-04-10' },
  ],
}

const SCHEMA = {
  employees:   ['id', 'name', 'department', 'salary', 'age', 'city'],
  departments: ['id', 'name', 'budget', 'location'],
  projects:    ['id', 'name', 'employee_id', 'status', 'deadline'],
}

// ─── SQL Engine ──────────────────────────────────────────────────────────────

function tokenize(sql) {
  const tokens = []
  let i = 0
  const s = sql.trim()
  while (i < s.length) {
    if (/\s/.test(s[i])) { i++; continue }
    if (s[i] === "'") {
      let j = i + 1
      while (j < s.length && s[j] !== "'") j++
      tokens.push({ type: 'STRING', val: s.slice(i + 1, j) })
      i = j + 1; continue
    }
    if (/\d/.test(s[i]) || (s[i] === '-' && /\d/.test(s[i + 1]))) {
      let j = i
      if (s[j] === '-') j++
      while (j < s.length && /[\d.]/.test(s[j])) j++
      tokens.push({ type: 'NUMBER', val: parseFloat(s.slice(i, j)) })
      i = j; continue
    }
    if (/[<>!=]/.test(s[i])) {
      let op = s[i]
      if (s[i + 1] === '=' || (s[i] === '<' && s[i + 1] === '>')) { op += s[i + 1]; i++ }
      tokens.push({ type: 'OP', val: op }); i++; continue
    }
    if (s[i] === ',') { tokens.push({ type: 'COMMA', val: ',' }); i++; continue }
    if (s[i] === '(') { tokens.push({ type: 'LPAREN', val: '(' }); i++; continue }
    if (s[i] === ')') { tokens.push({ type: 'RPAREN', val: ')' }); i++; continue }
    if (s[i] === '*') { tokens.push({ type: 'STAR', val: '*' }); i++; continue }
    if (s[i] === '.') { tokens.push({ type: 'DOT', val: '.' }); i++; continue }
    if (/[a-zA-Z_]/.test(s[i])) {
      let j = i
      while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++
      const word = s.slice(i, j)
      const kw = word.toUpperCase()
      const keywords = ['SELECT', 'FROM', 'WHERE', 'ORDER', 'BY', 'LIMIT', 'JOIN',
        'INNER', 'ON', 'AND', 'OR', 'NOT', 'ASC', 'DESC', 'GROUP',
        'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'AS', 'DISTINCT']
      tokens.push(kw === 'LIKE'
        ? { type: 'OP', val: kw }
        : { type: keywords.includes(kw) ? 'KW' : 'IDENT', val: keywords.includes(kw) ? kw : word })
      i = j; continue
    }
    if (s[i] !== ';') throw new Error(`Unexpected character '${s[i]}'`)
    i++
  }
  return tokens
}

function parseSQL(sql) {
  const tokens = tokenize(sql)
  let pos = 0
  const peek = () => tokens[pos]
  const consume = (type, val) => {
    const t = tokens[pos]
    if (!t) throw new Error(`Unexpected end of input, expected ${val || type}`)
    if (type && t.type !== type) throw new Error(`Expected ${val || type} but got '${t.val}'`)
    if (val && t.val !== val) throw new Error(`Expected '${val}' but got '${t.val}'`)
    pos++
    return t
  }
  const tryConsume = (type, val) => {
    const t = tokens[pos]
    if (!t) return null
    if (type && t.type !== type) return null
    if (val && t.val !== val) return null
    pos++
    return t
  }

  // col or table.col, names are case-insensitive
  const parseRef = () => {
    const name = consume('IDENT').val.toLowerCase()
    return tryConsume('DOT') ? `${name}.${consume('IDENT').val.toLowerCase()}` : name
  }

  consume('KW', 'SELECT')

  // DISTINCT
  let distinct = false
  if (peek()?.val === 'DISTINCT') { consume('KW', 'DISTINCT'); distinct = true }

  // Columns / aggregates
  const columns = []
  const parseExpr = () => {
    const t = tokens[pos]
    // aggregate COUNT(*)
    if (t?.type === 'KW' && ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'].includes(t.val)) {
      const fn = consume('KW').val
      consume('LPAREN')
      let arg
      if (peek()?.type === 'STAR') { consume('STAR'); arg = '*' }
      else arg = parseRef()
      consume('RPAREN')
      let alias = fn + '(' + arg + ')'
      if (peek()?.val === 'AS') { consume('KW'); alias = consume('IDENT').val }
      return { type: 'aggregate', fn, arg, alias }
    }
    if (t?.type === 'STAR') { consume('STAR'); return { type: 'star' } }
    if (t?.type === 'IDENT') {
      const col = parseRef()
      let alias = col
      if (peek()?.val === 'AS') { consume('KW'); alias = consume('IDENT').val }
      return { type: 'col', col, alias }
    }
    throw new Error(`Unexpected token in SELECT: '${t?.val}'`)
  }

  columns.push(parseExpr())
  while (tryConsume('COMMA')) columns.push(parseExpr())

  consume('KW', 'FROM')
  const table1 = consume('IDENT').val.toLowerCase()

  // JOIN
  let joinTable = null, joinCond = null
  if (peek()?.val === 'INNER' || peek()?.val === 'JOIN') {
    tryConsume('KW', 'INNER')
    consume('KW', 'JOIN')
    joinTable = consume('IDENT').val.toLowerCase()
    consume('KW', 'ON')
    const left = parseRef()
    consume('OP', '=')
    joinCond = { left, right: parseRef() }
  }

  // WHERE
  let whereClause = null
  if (peek()?.val === 'WHERE') {
    consume('KW', 'WHERE')
    whereClause = parseCondition()
  }

  // GROUP BY
  let groupBy = null
  if (peek()?.val === 'GROUP') {
    consume('KW', 'GROUP'); consume('KW', 'BY')
    groupBy = parseRef()
  }

  // ORDER BY
  let orderBy = null
  if (peek()?.val === 'ORDER') {
    consume('KW', 'ORDER'); consume('KW', 'BY')
    orderBy = []
    do {
      const col = parseRef()
      const dir = tryConsume('KW', 'DESC') ? 'DESC' : (tryConsume('KW', 'ASC'), 'ASC')
      orderBy.push({ col, dir })
    } while (tryConsume('COMMA'))
  }

  // LIMIT
  let limit = null
  if (peek()?.val === 'LIMIT') {
    consume('KW', 'LIMIT')
    limit = consume('NUMBER').val
  }

  if (peek()) throw new Error(`Unsupported syntax near '${peek().val}'`)

  // AND binds tighter than OR
  function parseCondition() {
    let left = parseAnd()
    while (tryConsume('KW', 'OR')) left = { type: 'logic', op: 'OR', left, right: parseAnd() }
    return left
  }

  function parseAnd() {
    let left = parseSingleCond()
    while (tryConsume('KW', 'AND')) left = { type: 'logic', op: 'AND', left, right: parseSingleCond() }
    return left
  }

  function parseSingleCond() {
    if (peek()?.val === 'NOT') {
      consume('KW', 'NOT')
      const cond = parseSingleCond()
      return { type: 'not', cond }
    }
    if (peek()?.type === 'LPAREN') {
      consume('LPAREN')
      const c = parseCondition()
      consume('RPAREN')
      return c
    }
    const col = parseRef()
    const negated = tryConsume('KW', 'NOT')
    const op = consume('OP', negated ? 'LIKE' : undefined).val
    const cmp = { type: 'cmp', col, op }
    if (peek()?.type === 'STRING') cmp.val = consume('STRING').val
    else if (peek()?.type === 'NUMBER') cmp.val = consume('NUMBER').val
    else cmp.ref = parseRef()
    return negated ? { type: 'not', cond: cmp } : cmp
  }

  return { columns, table: table1, joinTable, joinCond, whereClause, groupBy, orderBy, limit, distinct }
}

// Joined rows hold both "table.col" and "col" keys, single-table rows only "col"
const readCol = (row, ref) => (ref in row ? row[ref] : row[ref.split('.').pop()])

function evalCond(cond, row) {
  if (!cond) return true
  if (cond.type === 'logic') {
    if (cond.op === 'AND') return evalCond(cond.left, row) && evalCond(cond.right, row)
    if (cond.op === 'OR') return evalCond(cond.left, row) || evalCond(cond.right, row)
  }
  if (cond.type === 'not') return !evalCond(cond.cond, row)
  if (cond.type === 'cmp') {
    const rowVal = readCol(row, cond.col)
    const condVal = cond.ref ? readCol(row, cond.ref) : cond.val
    const r = typeof rowVal === 'number' ? rowVal : String(rowVal ?? '').toLowerCase()
    const c = typeof condVal === 'number' ? condVal : String(condVal ?? '').toLowerCase()
    switch (cond.op) {
      case '=':  return r == c
      case '!=': case '<>': return r != c
      case '>':  return r > c
      case '<':  return r < c
      case '>=': return r >= c
      case '<=': return r <= c
      case 'LIKE': {
        const pattern = String(condVal).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')
        return new RegExp('^' + pattern + '$', 'i').test(String(rowVal ?? ''))
      }
      default: return false
    }
  }
  return true
}

// Rejects tables and columns that do not exist instead of returning NULLs
function checkNames(ast) {
  const tables = [ast.table, ast.joinTable].filter(Boolean)
  tables.forEach(t => { if (!SCHEMA[t]) throw new Error(`Unknown table: ${t}`) })
  const known = new Set(tables.flatMap(t => SCHEMA[t].flatMap(c => [c, `${t}.${c}`])))
  const check = (ref, hint = '') => { if (!known.has(ref)) throw new Error(`Unknown column: ${ref}${hint}`) }
  const checkCond = c => {
    if (c.type === 'logic') { checkCond(c.left); checkCond(c.right) }
    else if (c.type === 'not') checkCond(c.cond)
    else { check(c.col); if (c.ref) check(c.ref, " (put text values in 'quotes')") }
  }
  ast.columns.forEach(c => {
    if (c.type === 'col') check(c.col)
    if (c.type === 'aggregate' && c.arg !== '*') check(c.arg)
  })
  if (ast.joinCond) { check(ast.joinCond.left); check(ast.joinCond.right) }
  if (ast.whereClause) checkCond(ast.whereClause)
  if (ast.groupBy) check(ast.groupBy)
  const aliases = new Set(ast.columns.map(c => c.alias?.toLowerCase()))
  ast.orderBy?.forEach(o => { if (!aliases.has(o.col)) check(o.col) })
}

// Returns the result rows plus how many rows each stage produced (for the plan)
function runQuery(sql) {
  const ast = parseSQL(sql.trim())
  checkNames(ast)
  let rows = DB[ast.table]
  const counts = { scan: rows.length }

  // JOIN
  if (ast.joinTable) {
    const merged = []
    for (const r1 of rows) {
      for (const r2 of DB[ast.joinTable]) {
        const combined = {}
        Object.entries(r1).forEach(([k, v]) => { combined[`${ast.table}.${k}`] = v; combined[k] = v })
        Object.entries(r2).forEach(([k, v]) => { combined[`${ast.joinTable}.${k}`] = v; if (!(k in combined)) combined[k] = v })
        if (combined[ast.joinCond.left] === combined[ast.joinCond.right]) merged.push(combined)
      }
    }
    rows = merged
    counts.join = rows.length
  }

  // WHERE
  if (ast.whereClause) {
    rows = rows.filter(r => evalCond(ast.whereClause, r))
    counts.filter = rows.length
  }

  // Each entry keeps its source row, so ORDER BY can use columns that are not selected
  let out

  // GROUP BY + aggregates
  const hasAgg = ast.columns.some(c => c.type === 'aggregate')
  if (hasAgg || ast.groupBy) {
    if (ast.columns.some(c => c.type === 'star')) throw new Error('SELECT * cannot be combined with GROUP BY or aggregates')
    const groups = ast.groupBy ? {} : { __all__: [] }
    const groupKey = ast.groupBy
    for (const row of rows) {
      const key = groupKey ? String(readCol(row, groupKey)) : '__all__'
      if (!groups[key]) groups[key] = []
      groups[key].push(row)
    }
    out = Object.values(groups).map(groupRows => {
      const result = {}
      for (const col of ast.columns) {
        if (col.type === 'aggregate') {
          const vals = col.arg === '*' ? groupRows.map(() => 1) : groupRows.map(r => readCol(r, col.arg)).filter(v => v != null)
          const nums = vals.map(Number)
          if (col.fn === 'COUNT') result[col.alias] = groupRows.length
          else if (col.fn === 'SUM')   result[col.alias] = nums.reduce((a, b) => a + b, 0)
          else if (col.fn === 'AVG')   result[col.alias] = nums.length ? +(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2) : null
          else if (col.fn === 'MIN')   result[col.alias] = vals.length ? vals.reduce((a, b) => (b < a ? b : a)) : null
          else if (col.fn === 'MAX')   result[col.alias] = vals.length ? vals.reduce((a, b) => (b > a ? b : a)) : null
        } else if (col.type === 'col') {
          result[col.alias] = groupRows.length ? readCol(groupRows[0], col.col) : null
        }
      }
      return { src: groupRows[0] || {}, view: result }
    })
    counts.group = out.length
  } else {
    // SELECT columns
    out = rows.map(row => {
      const view = {}
      for (const col of ast.columns) {
        if (col.type === 'col') view[col.alias] = readCol(row, col.col)
        else Object.keys(row).forEach(k => { if (!ast.joinTable || k.includes('.')) view[k] = row[k] })
      }
      return { src: row, view }
    })
  }

  // DISTINCT
  if (ast.distinct) {
    const seen = new Set()
    out = out.filter(({ view }) => {
      const key = JSON.stringify(view)
      if (seen.has(key)) return false
      seen.add(key); return true
    })
    counts.distinct = out.length
  }

  // ORDER BY
  if (ast.orderBy) {
    const sortVal = ({ src, view }, col) => {
      const alias = Object.keys(view).find(k => k.toLowerCase() === col)
      return alias ? view[alias] : readCol(src, col)
    }
    out.sort((a, b) => {
      for (const { col, dir } of ast.orderBy) {
        const x = sortVal(a, col), y = sortVal(b, col)
        if (x !== y) return (x < y ? -1 : 1) * (dir === 'ASC' ? 1 : -1)
      }
      return 0
    })
  }

  // LIMIT
  if (ast.limit != null) out = out.slice(0, ast.limit)

  return { rows: out.map(o => o.view), counts }
}

// ─── Examples ────────────────────────────────────────────────────────────────

const EXAMPLES = [
  { label: 'Everyone who works here', sql: 'SELECT * FROM employees' },
  { label: 'Well-paid engineers', sql: "SELECT name, salary FROM employees WHERE department = 'Engineering' AND salary > 100000 ORDER BY salary DESC" },
  { label: 'Who works on what', sql: 'SELECT employees.name, projects.name, projects.status FROM employees INNER JOIN projects ON employees.id = projects.employee_id' },
  { label: 'Average pay by department', sql: 'SELECT department, AVG(salary) AS avg_salary, COUNT(*) AS headcount FROM employees GROUP BY department ORDER BY avg_salary DESC' },
  { label: 'Names with an a', sql: "SELECT * FROM employees WHERE name LIKE '%a%'" },
  { label: 'The five highest salaries', sql: 'SELECT name, salary, city FROM employees ORDER BY salary DESC LIMIT 5' },
  { label: 'Projects still running', sql: "SELECT * FROM projects WHERE status = 'Active' ORDER BY deadline ASC" },
  { label: 'Budgets, largest first', sql: 'SELECT name, budget, location FROM departments ORDER BY budget DESC' },
]

// ─── Execution Plan Generator ─────────────────────────────────────────────

function generatePlan(sql) {
  const ast = parseSQL(sql.trim())
  const { rows: result, counts } = runQuery(sql)
  const steps = []
  const tableRows = counts.scan

  // Step 1: Table scan
  steps.push({
    op: 'Read the table',
    detail: ast.table,
    rows: tableRows,
    cost: tableRows,
    Icon: TableOutlined,
  })

  // Step 2: JOIN
  if (ast.joinTable) {
    const joinRows = DB[ast.joinTable]?.length || 0
    steps.push({
      op: 'Join two tables',
      detail: `${ast.table} with ${ast.joinTable}`,
      rows: counts.join,
      cost: tableRows * joinRows,
      Icon: LinkOutlined,
    })
  }

  // Step 3: WHERE filter
  if (ast.whereClause) {
    const condStr = formatCond(ast.whereClause)
    steps.push({
      op: 'Keep what matches',
      detail: condStr,
      rows: counts.filter,
      cost: counts.join ?? tableRows,
      Icon: FilterOutlined,
    })
  }

  // Step 4: GROUP BY + aggregation
  if (ast.groupBy || ast.columns.some(c => c.type === 'aggregate')) {
    const groups = counts.group
    steps.push({
      op: ast.groupBy ? 'Group and count' : 'Count it up',
      detail: ast.groupBy ? `by ${ast.groupBy}` : ast.columns.filter(c => c.type === 'aggregate').map(c => `${c.fn}(${c.arg})`).join(', '),
      rows: groups,
      cost: groups * 2,
      Icon: GroupOutlined,
    })
  }

  // Step 5: SELECT projection
  const colNames = ast.columns[0]?.type === 'star' ? '*' : ast.columns.map(c => c.alias || c.col).join(', ')
  steps.push({
    op: 'Pick the columns',
    detail: colNames === '*' ? 'all of them' : colNames,
    rows: steps[steps.length - 1].rows,
    cost: 1,
    Icon: ProfileOutlined,
  })

  // Step 6: DISTINCT
  if (ast.distinct) {
    steps.push({
      op: 'Drop the doubles',
      detail: 'each row once',
      rows: counts.distinct,
      cost: steps[steps.length - 1].rows,
      Icon: AimOutlined,
    })
  }

  // Step 7: ORDER BY
  if (ast.orderBy) {
    const n = steps[steps.length - 1]?.rows || 0
    steps.push({
      op: 'Sort',
      detail: ast.orderBy.map(o => `${o.col} ${o.dir}`).join(', '),
      rows: n,
      cost: n > 0 ? Math.ceil(n * Math.log2(Math.max(2, n))) : 0,
      Icon: SortAscendingOutlined,
    })
  }

  // Step 8: LIMIT
  if (ast.limit != null) {
    steps.push({
      op: 'Cut it short',
      detail: `the first ${ast.limit}`,
      rows: result.length,
      cost: 1,
      Icon: ScissorOutlined,
    })
  }

  // Step 9: RESULT
  steps.push({
    op: 'Done',
    detail: `${result.length} row${result.length === 1 ? '' : 's'} returned`,
    rows: result.length,
    cost: 0,
    Icon: CheckOutlined,
  })

  return steps
}

function formatCond(c) {
  if (!c) return ''
  if (c.type === 'logic') {
    const side = s => (c.op === 'AND' && s.op === 'OR' ? `(${formatCond(s)})` : formatCond(s))
    return `${side(c.left)} ${c.op} ${side(c.right)}`
  }
  if (c.type === 'not') return `NOT ${formatCond(c.cond)}`
  if (c.type === 'cmp') return `${c.col} ${c.op} ${c.ref ? c.ref : typeof c.val === 'string' ? `'${c.val}'` : c.val}`
  return ''
}

/* The way the answer was made, with a bar for the rows that are left after each step */
function PlanView({ steps }) {
  const most = Math.max(1, ...steps.map((s) => s.rows))
  return (
    <ol className='space-y-1'>
      {steps.map(({ Icon, ...step }, i) => (
        <li key={i} className='mo-rise grid grid-cols-[44px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-2 sm:grid-cols-[44px_170px_minmax(0,1fr)_120px]' style={{ animationDelay: `${i * 60}ms` }}>
          <span className='row-span-2 grid h-11 w-11 place-items-center rounded-xl bg-surface-2 text-lg text-accent sm:row-span-1'><Icon /></span>
          <span className='text-base font-semibold text-ink-1'>{step.op}</span>
          <span className='col-start-2 min-w-0 break-words text-[15px] text-ink-2 sm:col-start-auto'>{step.detail}</span>
          <span className='col-start-2 sm:col-start-auto'>
            <span className='block text-[15px] tabular-nums text-ink-1 sm:text-right'>{step.rows} row{step.rows === 1 ? '' : 's'}</span>
            <span aria-hidden className='mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-2'><i className='block h-full rounded-full bg-accent' style={{ width: `${(step.rows / most) * 100}%` }} /></span>
          </span>
        </li>
      ))}
    </ol>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

// Runs a query and explains it. The page opens with the first example already answered.
function answer(sql) {
  const t0 = performance.now()
  try {
    const { rows } = runQuery(sql)
    const time = (performance.now() - t0).toFixed(2)
    return { rows, time, plan: generatePlan(sql) }
  } catch (e) {
    return { error: e.message }
  }
}

export default function SQLPlayground() {
  const [sql, setSql] = useState(EXAMPLES[0].sql)
  const [out, setOut] = useState(() => answer(EXAMPLES[0].sql))
  const [view, setView] = useState('rows') // rows | plan
  const textareaRef = useRef(null)

  const execute = (text = sql, next = 'rows') => {
    if (!text.trim()) return
    setSql(text)
    setOut(answer(text))
    setView(next)
  }

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); execute() }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      const start = e.target.selectionStart
      const end = e.target.selectionEnd
      const newVal = sql.substring(0, start) + '  ' + sql.substring(end)
      setSql(newVal)
      requestAnimationFrame(() => { if (textareaRef.current) { textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2 } })
    }
  }

  const { rows, time, plan, error } = out
  const columns = rows?.length ? Object.keys(rows[0]) : []

  return (
    <Deck
      side={
        <>
          <div>
            <Label>Try one of these</Label>
            <ul className='-mx-3'>
              {EXAMPLES.map((ex) => (
                <li key={ex.label}>
                  <Button variant='bare' onClick={() => execute(ex.sql)} aria-pressed={sql === ex.sql}
                    className={`min-h-[46px] w-full rounded-xl px-3 text-left text-base transition-colors ${sql === ex.sql ? 'bg-surface-2 font-semibold text-ink-1' : 'text-ink-2 hover:bg-surface-2 hover:text-ink-1'}`}>
                    {ex.label}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Label>The three tables</Label>
            <ul className='space-y-3'>
              {Object.entries(SCHEMA).map(([tbl, cols]) => (
                <li key={tbl}>
                  <Button variant='bare' onClick={() => execute(`SELECT * FROM ${tbl}`)} className='min-h-[44px] text-left text-base font-semibold text-accent underline-offset-4 hover:underline'>{tbl}</Button>
                  <p className='break-words text-[15px] leading-relaxed text-ink-2'>{cols.join(', ')}</p>
                </li>
              ))}
            </ul>
          </div>
        </>
      }
    >
      <textarea
        ref={textareaRef} value={sql} aria-label='Your query' rows={5} spellCheck={false}
        onChange={e => setSql(e.target.value)} onKeyDown={onKeyDown} placeholder='SELECT * FROM employees'
        className='block min-h-[150px] w-full resize-y rounded-2xl border border-line-strong bg-bg px-5 py-4 font-mono text-base leading-relaxed text-ink-1 placeholder:text-ink-3 focus:border-accent focus:outline-none'
      />
      <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
        <div className='flex gap-3'>
          <Act variant='primary' onClick={() => execute()} title='Ctrl + Enter'>Run</Act>
          <Act onClick={() => execute(sql, 'plan')}>Explain</Act>
        </div>
        {rows && <CategoryRail small label='Show' value={view} onChange={setView} options={[{ key: 'rows', label: 'Answer' }, { key: 'plan', label: 'How it got there' }]} />}
      </div>

      {error && <p role='alert' className='mt-5 rounded-2xl bg-accent-rose/15 px-5 py-4 text-base text-ink-1'>{error}</p>}

      {rows && view === 'rows' && (
        <div className='mt-5'>
          <Label say={time && (+time < 0.1 ? 'under 0.1 ms' : `${time} ms`)}>{rows.length} row{rows.length === 1 ? '' : 's'}</Label>
          {rows.length > 0 && (
            <div className='overflow-x-auto rounded-2xl bg-bg'>
              <table className='w-full text-left text-[15px]'>
                <thead><tr>{columns.map(c => <th key={c} scope='col' className='whitespace-nowrap border-b border-line-strong px-4 py-3 font-semibold text-accent'>{c}</th>)}</tr></thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className='border-b border-line last:border-0'>
                      {columns.map(c => (
                        <td key={c} className='whitespace-nowrap px-4 py-3 tabular-nums text-ink-1'>
                          {row[c] === null || row[c] === undefined ? <span className='text-ink-2'>NULL</span> : String(row[c])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {plan && view === 'plan' && <div className='mt-5'><PlanView steps={plan} /></div>}
    </Deck>
  )
}
