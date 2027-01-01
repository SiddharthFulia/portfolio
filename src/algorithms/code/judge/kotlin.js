// Kotlin from 1.9 on, on Java 11 or newer. See code/judged.js for what goes in and out.
import { doesOf, fieldsOf, isClass, nodesOf, typeOf, uses } from '../forms.js'
import { AT_ONCE, callsOf, stays } from './shared.js'

const PAGE = (lines, tree, list) => `object Page_ {
  private val out = java.io.FileOutputStream(java.io.FileDescriptor.out)
  private lateinit var from: java.io.BufferedReader
  private var token = ""
  private var line = ""
  @JvmField var at = 0
  private var runs = false
  private var spent = 0L
  private var start = 0L
  private var since = 0L

  private var lines = 0
  // What the solution prints. Each way out of the program costs time: the first lines of a test go out at once, later ones together.
  private fun paper(to: java.io.FileDescriptor) = java.io.PrintStream(object : java.io.BufferedOutputStream(java.io.FileOutputStream(to), 4096) {
    override fun flush() { if (lines < ${AT_ONCE}) { lines++; super.flush() } }
  }, true, "UTF-8")
  fun put(text: String) { out.write(("\\n@" + token + " " + text + "\\n").toByteArray()); out.flush() }
  fun begin() {
    from = java.io.BufferedReader(java.io.InputStreamReader(System.\`in\`, "UTF-8"), 65536)
    System.setIn(java.io.ByteArrayInputStream(ByteArray(0)))
    System.setOut(paper(java.io.FileDescriptor.out))
    System.setErr(paper(java.io.FileDescriptor.err))
    token = from.readLine()
    put("ready")
  }
  fun next(): Boolean { line = from.readLine() ?: ""; since = System.nanoTime(); spent = 0; at = 1; return line != "" }
  fun go() { runs = true; start = System.nanoTime() }
  fun rest() { val now = System.nanoTime(); if (runs) spent += now - start; runs = false }
  fun say(text: String) { val whole = System.nanoTime() - since; lines = 0; System.out.flush(); System.err.flush(); lines = 0; put((spent / 1000).toString() + " " + (whole / 1000) + " " + text) }
  fun fault(e: Throwable) {
    rest()
    val where = e.stackTrace.firstOrNull { it.fileName == "Main.kt" && it.lineNumber in 1..${lines} }?.lineNumber ?: 0
    val words = try { e.toString() } catch (no: Throwable) { e.javaClass.name }
    say("!" + (if (e is StackOverflowError) "deep" else if (e is OutOfMemoryError) "memory" else "error") + " " + where + " " + text(words.take(600)))
  }

  fun more(): Boolean { if (line[at] == ',') at++; if (line[at] == ']') { at++; return false }; return true }
  fun long(): Long {
    val minus = line[at] == '-'
    if (minus) at++
    var x = 0L
    while (line[at] in '0'..'9') { x = x * 10 + (line[at] - '0'); at++ }
    return if (minus) -x else x
  }
  fun int(): Int = long().toInt()
  fun double(): Double { val first = at; while (line[at] != ',' && line[at] != ']') at++; return line.substring(first, at).toDouble() }
  fun bool(): Boolean { val yes = line[at] == 't'; at += if (yes) 4 else 5; return yes }
  fun string(): String {
    val all = StringBuilder()
    at++
    while (line[at] != '"') {
      var c = line[at++]
      if (c != '\\\\') { all.append(c); continue }
      c = line[at++]
      when (c) {
        'u' -> { all.append(line.substring(at, at + 4).toInt(16).toChar()); at += 4 }
        'n' -> all.append('\\n')
        't' -> all.append('\\t')
        'r' -> all.append('\\r')
        'b' -> all.append('\\b')
        'f' -> all.append(12.toChar())
        else -> all.append(c)
      }
    }
    at++
    return all.toString()
  }
  fun char(): Char = string().firstOrNull() ?: ' '
  inline fun <T> list(one: () -> T): ArrayList<T> { val all = ArrayList<T>(); at++; while (more()) all.add(one()); return all }

  fun show(to: StringBuilder, x: Any?) {
    when {
      x == null || x is Boolean || x is Int || x is Long || x is Short || x is Byte -> to.append(x)
      x is Double || x is Float -> { val d = (x as Number).toDouble(); if (d.isNaN() || d.isInfinite()) to.append("null") else to.append(x) }
      x is Number -> to.append(x)
      x.javaClass.isArray -> { to.append('['); for (i in 0 until java.lang.reflect.Array.getLength(x)) { if (i > 0) to.append(','); show(to, java.lang.reflect.Array.get(x, i)) }; to.append(']') }
      x is Pair<*, *> -> show(to, listOf(x.first, x.second))
      x is Map<*, *> -> show(to, x.entries.map { listOf(it.key, it.value) })
      x is Iterable<*> -> { to.append('['); var first = true; for (y in x) { if (!first) to.append(','); first = false; show(to, y) }; to.append(']') }
${tree ? `      x is TreeNode -> {
        val all = ArrayList<TreeNode?>()
        var last = 0
        var i = 0
        all.add(x)
        while (i < all.size && i < 400000) { val n = all[i++]; if (n != null) { last = i; all.add(n.left); all.add(n.right) } }
        to.append('[')
        for (j in 0 until last) { if (j > 0) to.append(','); to.append(all[j]?.value) }
        to.append(']')
      }
` : ''}${list ? `      x is ListNode -> {
        var n: ListNode? = x
        var i = 0
        to.append('[')
        while (n != null && i < 250000) { if (i++ > 0) to.append(','); to.append(n.value); n = n.next }
        to.append(']')
      }
` : ''}      else -> {
        to.append('"')
        for (c in x.toString()) { if (c == '"' || c == '\\\\') to.append('\\\\').append(c) else if (c.code < 32 || c.isSurrogate()) to.append("\\\\u").append(c.code.toString(16).padStart(4, '0')) else to.append(c) }
        to.append('"')
      }
    }
  }
  fun text(x: Any?): String { val to = StringBuilder(); show(to, x); return to.toString() }
${tree ? `  fun tree(): TreeNode? {
    val all = ArrayList<TreeNode>()
    var i = 0
    at++
    while (more()) {
      if (line[at] == 'n') at += 4
      else {
        val n = TreeNode(int())
        if (i > 0) { val up = all[(i - 1) / 2]; if (i % 2 == 1) up.left = n else up.right = n }
        all.add(n)
      }
      i++
    }
    return all.firstOrNull()
  }
` : ''}${list ? `  fun chain(values: List<Int> = list { int() }, back: Int = -1): ListNode? {
    val all = values.map { ListNode(it) }
    for (i in 1 until all.size) all[i - 1].next = all[i]
    if (back >= 0) all.last().next = all[back]
    return all.firstOrNull()
  }
  fun ring(): ListNode? {
    at++; more()
    val values = list { int() }
    more()
    var back = -1
    if (line[at] == 'n') at += 4 else back = int()
    more()
    return chain(values, back)
  }
` : ''}}
`
const ONE = { int: 'int', long: 'long', double: 'double', bool: 'bool', string: 'string', char: 'char', tree: 'tree', list: 'chain', ring: 'ring' }
const SMALL = { int: 'toIntArray', long: 'toLongArray', double: 'toDoubleArray', bool: 'toBooleanArray', char: 'toCharArray' }
const read = (t) => {
  const { base, depth } = typeOf(t)
  let text = `Page_.${ONE[base]}()`
  for (let d = 1; d <= depth; d++) text = `Page_.list { ${text} }.${(d === 1 && SMALL[base]) || 'toTypedArray'}()`
  return text
}

export default function build({ problem, code }) {
  const { call } = problem, fields = fieldsOf(problem).map(([k, t]) => [`${k}_`, t]), names = fields.map(([k]) => k).join(', '), same = stays(problem), list = uses(problem, 'list') || uses(problem, 'ring')
  const bare = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''), at = /\bclass\s+Solution\b/.test(bare) ? 'Solution().' : /\bobject\s+Solution\b/.test(bare) ? 'Solution.' : ''
  const take = ([k, t]) => `Page_.more(); val ${k} = ${read(t)}`, reads = fields.map((f) => `  ${take(f)}\n`).join('')
  const body = isClass(problem)
    ? `${reads}  val out = StringBuilder("=[")
  Page_.more(); Page_.at++
  Page_.go()
  val it = ${call.name}(${names})
  Page_.rest()
  while (Page_.more()) {
    Page_.at++; Page_.more()
    val verb = Page_.string()
    if (out.length > 2) out.append(',')
${callsOf(doesOf(problem), (verb, takes, gives) => {
    const args = takes.map(([k, t]) => [`${k}_`, t]), run = `it.${verb}(${args.map(([k]) => k).join(', ')})`
    return [`if (verb == "${verb}") {`, ...args.map((a) => `  ${take(a)}`), gives === 'void' ? `  Page_.go(); ${run}; Page_.rest(); out.append("null")` : `  Page_.go(); val got = ${run}; Page_.rest(); Page_.show(out, got)`, '}']
  }, '    ', ' else ')}
    Page_.more()
  }
  Page_.say(out.append(']').toString())
`
    : `${reads}${same.map((k, i) => `  val was${i} = Page_.text(${k}_)\n`).join('')}  Page_.go()
  val got = ${at}${call.name}(${names})
  Page_.rest()
${same.map((k, i) => `  if (Page_.text(${k}_) != was${i}) { Page_.say("~${k}"); return }\n`).join('')}  Page_.say("=" + Page_.text(got))
`
  return `${code.replace(/^(\s*)(package\s+[\w.]+)/, (_, a, b) => a + ' '.repeat(b.length))}

// ── Added by the page ──
${nodesOf('kotlin', problem)}${PAGE(code.split('\n').length, uses(problem, 'tree'), list)}private fun page_test() {
${body}}
fun main() {
  Page_.begin()
  while (Page_.next()) {
    try { page_test() } catch (e: Throwable) { Page_.fault(e) }
  }
  System.exit(0)
}
`
}
