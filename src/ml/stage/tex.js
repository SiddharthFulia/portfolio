// Finds the signs of a formula in its TeX and gives each a name, so that the page can light them up one by one.
const PIECE = /\\[a-zA-Z]+\*?|\\.|\s+|[\s\S]/gu
// These read a word in braces and not a formula.
const WORDS = new Set(['\\begin', '\\end', '\\text', '\\textbf', '\\textit', '\\mathrm', '\\operatorname', '\\operatorname*', '\\color', '\\tag', '\\hspace', '\\mathop'])
const pieces = (tex) => tex.match(PIECE) ?? []
const solid = (list) => list.filter((t) => t.trim())
const GREEK = /^(alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|varphi|chi|psi|omega|nabla|Gamma|Delta|Theta|Lambda|Sigma|Phi|Psi|Omega|ell)(?![a-zA-Z])/
/** mu_j and \mu_j and \mu_{j} are the same sign. */
export const plain = (s) => String(s).replace(/\\(mathbf|boldsymbol|mathcal|vec|hat|bar|tilde)(?![a-zA-Z])/g, '$1').replace(/[\\{}\s]/g, '')
const asTex = (key) => (GREEK.test(key) ? `\\${key}` : key)

/** The TeX of each name in `put`: as the page writes the sign, else the name itself. */
export function signsOf(put, signs = []) {
  return Object.keys(put ?? {}).map((key) => { const s = signs.find(([tex]) => tex === key) ?? signs.find(([tex]) => plain(tex) === plain(key)); return { key, tex: s?.[0] ?? asTex(key), say: s?.[1] ?? '' } })
}

function group(list, i) { // the end of { … } that begins at i
  let deep = 0
  for (let j = i; j < list.length; j++) { if (list[j] === '{') deep++; else if (list[j] === '}' && --deep === 0) return j }
  return list.length - 1
}
const nextSolid = (list, i) => { while (i < list.length && !list[i].trim()) i++; return i }

/** `tex` with \htmlData around each sign: data-put is its place in `signs`. */
export function marked(tex, signs) {
  const list = pieces(tex), ways = (t) => { const m = t.match(/^([^/]+)\/([^/]+)$/); return [t, ...(m ? [`\\frac{${m[1]}}{${m[2]}}`] : [])] } // a / b also stands as a fraction
  const wanted = signs.flatMap((s, i) => ways(s.tex).map((t) => ({ i, want: solid(pieces(t)) }))).filter((s) => s.want.length).sort((a, b) => b.want.length - a.want.length)
  const match = (at, want) => { let i = at; for (const w of want) { i = nextSolid(list, i); if (list[i] !== w) return -1; i++ } return i }
  const strictly = new Set(), loosely = new Set()
  const walk = (loose) => {
    let out = ''
    for (let i = 0; i < list.length;) {
      let hit = null
      if (list[i].trim()) for (const s of wanted) {
        let end = match(i, s.want)
        if (end < 0) continue
        const after = nextSolid(list, end), more = list[after] === '_' && !s.want.includes('_')
        if (more && (!loose || strictly.has(s.i))) continue // x_i is another sign than x …
        if (more) { const j = nextSolid(list, after + 1); end = list[j] === '{' ? group(list, j) + 1 : j + 1 } // … unless x stands nowhere alone
        hit = { s, end }
        break
      }
      if (hit) { (loose ? loosely : strictly).add(hit.s.i); out += `{\\htmlData{put=${hit.s.i}}{${list.slice(i, hit.end).join('')}}}`; i = hit.end; continue }
      if (WORDS.has(list[i])) { const j = nextSolid(list, i + 1), end = list[j] === '{' ? group(list, j) : i; out += list.slice(i, end + 1).join(''); i = end + 1; continue }
      out += list[i++]
    }
    return out
  }
  const first = walk(false)
  if (strictly.size === signs.length) return first
  const second = walk(true)
  return loosely.size > strictly.size ? second : first
}

const STEP = /\\(begin|end|left|right)(?![a-zA-Z])|\\q?quad(?![a-zA-Z])|\\\\(?:\s*\[[^\]]*\])?|\\[^a-zA-Z]|[{}&]/g
/** `tex` in pieces at every `cut(token)` that stands outside of brackets and environments. */
function split(tex, cut) {
  const out = [], between = []
  let deep = 0, from = 0
  for (const m of tex.matchAll(STEP)) {
    const t = m[0]
    if (t === '{' || t === '\\begin' || t === '\\left') deep++
    else if (t === '}' || t === '\\end' || t === '\\right') deep--
    else if (!deep && cut(t)) { out.push(tex.slice(from, m.index)); between.push(t); from = m.index + t.length }
  }
  out.push(tex.slice(from))
  return { out, between }
}
/** A formula at its own gaps (\quad and \qquad), so that the parts can stand one under the other. */
export const partsOf = (tex) => split(String(tex), (t) => /^\\q?quad$/.test(t)).out.map((t) => t.trim()).filter(Boolean)
/** The lines of an aligned or gathered formula without what holds them in columns: for a box that is too narrow for the columns. */
export function rowsOf(tex) {
  const whole = String(tex).trim().match(/^\\begin\{(aligned|gathered|align\*?|gather\*?|array)\}(?:\{[^{}]*\})?([\s\S]*)\\end\{\1\}$/)
  if (!whole || whole[2].includes(`\\begin{${whole[1]}}`)) return [String(tex)]
  const pairs = whole[1].startsWith('align') // here every second & only aligns, the others begin a new column
  return split(whole[2], (t) => t.startsWith('\\\\')).out.map((row) => {
    const { out, between } = split(row, (t) => t === '&')
    return out.map((t, i) => t + (i < between.length ? (pairs && i % 2 === 0 ? ' ' : ' \\quad ') : '')).join('')
  }).filter((row) => partsOf(row).length)
}
