import { useState, useCallback, useRef } from 'react'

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
  { label: 'Select all employees', sql: 'SELECT * FROM employees' },
  { label: 'High-salary engineers', sql: "SELECT name, salary FROM employees WHERE department = 'Engineering' AND salary > 100000 ORDER BY salary DESC" },
  { label: 'JOIN employees & projects', sql: 'SELECT employees.name, projects.name, projects.status FROM employees INNER JOIN projects ON employees.id = projects.employee_id' },
  { label: 'Avg salary by department', sql: 'SELECT department, AVG(salary) AS avg_salary, COUNT(*) AS headcount FROM employees GROUP BY department ORDER BY avg_salary DESC' },
  { label: 'LIKE name search', sql: "SELECT * FROM employees WHERE name LIKE '%a%'" },
  { label: 'Top 5 highest paid', sql: 'SELECT name, salary, city FROM employees ORDER BY salary DESC LIMIT 5' },
  { label: 'Active projects', sql: "SELECT * FROM projects WHERE status = 'Active' ORDER BY deadline ASC" },
  { label: 'Department budgets', sql: 'SELECT name, budget, location FROM departments ORDER BY budget DESC' },
]

// ─── Component ───────────────────────────────────────────────────────────────

// ─── Execution Plan Generator ─────────────────────────────────────────────

function generatePlan(sql) {
  const ast = parseSQL(sql.trim())
  const { rows: result, counts } = runQuery(sql)
  const steps = []
  const tableRows = counts.scan

  // Step 1: Table scan
  steps.push({
    op: 'TABLE SCAN',
    detail: ast.table,
    rows: tableRows,
    cost: tableRows,
    color: 'from-blue-500 to-cyan-500',
    icon: '📋',
  })

  // Step 2: JOIN
  if (ast.joinTable) {
    const joinRows = DB[ast.joinTable]?.length || 0
    steps.push({
      op: 'NESTED LOOP JOIN',
      detail: `${ast.table} ⋈ ${ast.joinTable}`,
      rows: counts.join,
      cost: tableRows * joinRows,
      color: 'from-purple-500 to-pink-500',
      icon: '🔗',
    })
  }

  // Step 3: WHERE filter
  if (ast.whereClause) {
    const condStr = formatCond(ast.whereClause)
    steps.push({
      op: 'FILTER',
      detail: condStr,
      rows: counts.filter,
      cost: counts.join ?? tableRows,
      color: 'from-yellow-500 to-orange-500',
      icon: '🔍',
    })
  }

  // Step 4: GROUP BY + aggregation
  if (ast.groupBy || ast.columns.some(c => c.type === 'aggregate')) {
    const groups = counts.group
    steps.push({
      op: ast.groupBy ? 'GROUP BY + AGGREGATE' : 'AGGREGATE',
      detail: ast.groupBy ? `group on "${ast.groupBy}"` : ast.columns.filter(c => c.type === 'aggregate').map(c => `${c.fn}(${c.arg})`).join(', '),
      rows: groups,
      cost: groups * 2,
      color: 'from-green-500 to-emerald-500',
      icon: '📊',
    })
  }

  // Step 5: SELECT projection
  const colNames = ast.columns[0]?.type === 'star' ? '*' : ast.columns.map(c => c.alias || c.col).join(', ')
  steps.push({
    op: 'PROJECT',
    detail: colNames,
    rows: steps[steps.length - 1].rows,
    cost: 1,
    color: 'from-cyan-500 to-blue-500',
    icon: '📌',
  })

  // Step 6: DISTINCT
  if (ast.distinct) {
    steps.push({
      op: 'DISTINCT',
      detail: 'remove duplicates (hash)',
      rows: counts.distinct,
      cost: steps[steps.length - 1].rows,
      color: 'from-indigo-500 to-purple-500',
      icon: '🎯',
    })
  }

  // Step 7: ORDER BY
  if (ast.orderBy) {
    const n = steps[steps.length - 1]?.rows || 0
    steps.push({
      op: 'SORT',
      detail: ast.orderBy.map(o => `${o.col} ${o.dir}`).join(', '),
      rows: n,
      cost: n > 0 ? Math.ceil(n * Math.log2(Math.max(2, n))) : 0,
      color: 'from-amber-500 to-yellow-500',
      icon: '↕️',
    })
  }

  // Step 8: LIMIT
  if (ast.limit != null) {
    steps.push({
      op: 'LIMIT',
      detail: `top ${ast.limit}`,
      rows: result.length,
      cost: 1,
      color: 'from-red-500 to-orange-500',
      icon: '✂️',
    })
  }

  // Step 9: RESULT
  steps.push({
    op: 'RESULT',
    detail: `${result.length} row${result.length === 1 ? '' : 's'} returned`,
    rows: result.length,
    cost: 0,
    color: 'from-green-400 to-emerald-400',
    icon: '✅',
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

/* ── Plan Visualization ── */
function PlanView({ steps }) {
  const totalCost = steps.reduce((s, step) => s + step.cost, 0)
  return (
    <div className="mt-4 space-y-1">
      <div className="text-xs text-ink-3 mb-3 flex items-center gap-3">
        <span>Execution Plan</span>
        <span className="text-cyan-400 font-mono">{steps.length} steps</span>
        <span className="text-purple-400 font-mono">cost: {totalCost}</span>
      </div>
      {steps.map((step, i) => (
        <div key={i} className="flex items-stretch gap-0">
          {/* Connector */}
          <div className="w-8 flex flex-col items-center shrink-0">
            <div className={`w-3 h-3 rounded-full bg-gradient-to-br ${step.color} shrink-0 ring-2 ring-gray-900`} />
            {i < steps.length - 1 && <div className="w-px flex-1 bg-gray-700" />}
          </div>
          {/* Node */}
          <div className="flex-1 pb-3">
            <div className="bg-surface-2/60 border border-gray-700/50 rounded-lg p-3 hover:border-gray-600 transition-colors">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm">{step.icon}</span>
                <span className={`text-xs font-bold bg-gradient-to-r ${step.color} bg-clip-text text-transparent`}>{step.op}</span>
                {step.cost > 0 && (
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-[10px] text-ink-3 font-mono">{step.rows} rows</span>
                    <div className="w-16 h-1.5 bg-surface-1 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full bg-gradient-to-r ${step.color}`}
                        style={{ width: `${Math.min(100, (step.cost / Math.max(1, totalCost)) * 100)}%` }} />
                    </div>
                  </div>
                )}
              </div>
              <div className="text-[11px] text-ink-2 font-mono truncate" title={step.detail}>{step.detail}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function SQLPlayground() {
  const [sql, setSql] = useState(EXAMPLES[0].sql)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const [time, setTime] = useState(null)
  const [plan, setPlan] = useState(null)
  const [showPlan, setShowPlan] = useState(false)
  const [schemaOpen, setSchemaOpen] = useState(() => window.innerWidth >= 640)
  const textareaRef = useRef(null)

  const execute = useCallback(() => {
    if (!sql.trim()) return
    const t0 = performance.now()
    try {
      const { rows } = runQuery(sql)
      setResults(rows)
      setError(null)
      setTime((performance.now() - t0).toFixed(2))
      // Auto-generate plan on run
      try { setPlan(generatePlan(sql)) } catch { setPlan(null) }
    } catch (e) {
      setError(e.message)
      setResults(null)
      setTime(null)
      setPlan(null)
    }
  }, [sql])

  const explain = useCallback(() => {
    if (!sql.trim()) return
    try {
      const steps = generatePlan(sql)
      setPlan(steps)
      setShowPlan(true)
      setError(null)
    } catch (e) {
      setError(e.message)
      setPlan(null)
    }
  }, [sql])

  const onKeyDown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); execute() }
    if (e.key === 'Tab') {
      e.preventDefault()
      const start = e.target.selectionStart
      const end = e.target.selectionEnd
      const newVal = sql.substring(0, start) + '  ' + sql.substring(end)
      setSql(newVal)
      requestAnimationFrame(() => { if (textareaRef.current) { textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2 } })
    }
  }

  const columns = results?.length ? Object.keys(results[0]) : []

  return (
    <div className="bg-surface-1 rounded-xl p-5 text-ink-1">
      <div className="flex flex-col gap-4 sm:flex-row">
        {schemaOpen && (
          <div className="sm:w-44 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-ink-3 font-mono uppercase tracking-wide">Schema</span>
              <button onClick={() => setSchemaOpen(false)} aria-label="Hide schema" className="text-ink-3 hover:text-ink-2 text-xs">✕</button>
            </div>
            {Object.entries(SCHEMA).map(([tbl, cols]) => (
              <div key={tbl} className="mb-3">
                <div className="text-cyan-400 font-mono text-xs font-bold mb-1">{tbl}</div>
                {cols.map(c => (
                  <div key={c} className="text-ink-3 font-mono text-xs pl-2 py-0.5">{c}</div>
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap gap-2 mb-3 items-center">
            {!schemaOpen && (
              <button onClick={() => setSchemaOpen(true)} className="px-2.5 py-1 bg-surface-2 hover:bg-gray-700 text-ink-2 text-xs rounded font-mono">Schema</button>
            )}
            <select
              onChange={e => { const ex = EXAMPLES.find(x => x.label === e.target.value); if (ex) setSql(ex.sql) }}
              className="bg-surface-2 border border-gray-700 text-ink-2 text-xs rounded px-2 py-1.5 focus:outline-none focus:border-cyan-600 font-mono"
              value="">
              <option value="" disabled>Examples…</option>
              {EXAMPLES.map(ex => <option key={ex.label} value={ex.label}>{ex.label}</option>)}
            </select>
            <button onClick={explain}
              className="px-3 py-1.5 bg-purple-600/30 hover:bg-purple-600/50 text-purple-400 text-xs rounded-lg font-semibold transition-colors ml-auto border border-purple-600/30">
              Explain
            </button>
            <button onClick={execute}
              className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-ink-1 text-sm rounded-lg font-semibold transition-colors">
              Run
            </button>
            <span className="text-ink-3 text-xs font-mono">Ctrl+Enter</span>
          </div>

          <textarea
            ref={textareaRef}
            value={sql}
            onChange={e => setSql(e.target.value)}
            onKeyDown={onKeyDown}
            rows={5}
            spellCheck={false}
            className="w-full bg-bg border border-gray-700 rounded-xl px-4 py-3 font-mono text-sm text-cyan-200 focus:outline-none focus:border-cyan-600 resize-y placeholder-gray-700"
            placeholder="SELECT * FROM employees"
          />

          {error && (
            <div role="alert" className="mt-3 p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-400 font-mono text-sm">
              Error: {error}
            </div>
          )}

          {results && (
            <div className="mt-3">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-ink-3 text-xs font-mono">{results.length} row{results.length !== 1 ? 's' : ''}</span>
                {time && <span className="text-ink-3 text-xs font-mono">{time}ms</span>}
              </div>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-sm font-mono">
                  <thead>
                    <tr className="bg-surface-2">
                      {columns.map(c => (
                        <th key={c} className="px-4 py-2 text-left text-cyan-400 font-semibold text-xs uppercase tracking-wide border-b border-gray-700">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((row, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-bg' : 'bg-surface-1/50'}>
                        {columns.map(c => (
                          <td key={c} className="px-4 py-2 text-ink-2 border-b border-line/50 whitespace-nowrap">
                            {row[c] === null || row[c] === undefined ? <span className="text-ink-3">NULL</span> : String(row[c])}
                          </td>
                        ))}
                      </tr>
                    ))}
                    {results.length === 0 && (
                      <tr><td colSpan={columns.length || 1} className="px-4 py-6 text-center text-ink-3">No rows returned</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Execution Plan */}
          {plan && (
            <div>
              <button onClick={() => setShowPlan(p => !p)}
                className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 mt-3 mb-1 transition-colors">
                <svg className={`w-3 h-3 transition-transform ${showPlan ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
                Execution Plan
              </button>
              {showPlan && <PlanView steps={plan} />}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
