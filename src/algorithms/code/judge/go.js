// Go from 1.21 on. See code/judged.js for what goes in and out.
import { FORMS, doesOf, fieldsOf, isClass, nodesOf, typeOf, uses } from '../forms.js'
import { callsOf, stays } from './shared.js'

// Imports have to stand before everything else: they go behind the package line, on the same line.
const IMPORTS = ['bufio', 'encoding/json', 'fmt', 'os', 'reflect', 'runtime', 'runtime/debug', 'strconv', 'strings', 'time', 'unicode/utf8'].map((p) => `import page_${p.split('/').pop()} "${p}"`).join('; ')
const HEAD = /^((?:\s|\/\/[^\n]*(?=\n)|\/\*[\s\S]*?\*\/)*)package[ \t]+\w+/

const PAGE = (lines, tree, list) => `
var page_in = page_bufio.NewReaderSize(page_os.Stdin, 65536)
var page_out = page_os.Stdout
var page_line []byte
var page_token string
var page_at int
var page_runs bool
var page_spent page_time.Duration
var page_from, page_since page_time.Time

func page_next() bool {
	page_line, _ = page_in.ReadBytes('\\n')
	page_since, page_spent, page_at = page_time.Now(), 0, 1
	return len(page_line) > 2
}
func page_go() { page_runs, page_from = true, page_time.Now() }
func page_rest() {
	if page_runs {
		page_spent += page_time.Since(page_from)
	}
	page_runs = false
}
func page_put(text string) { page_out.WriteString("\\n@" + page_token + " " + text + "\\n") }
func page_say(text string) {
	page_put(page_fmt.Sprintf("%d %d %s", page_spent.Microseconds(), page_time.Since(page_since).Microseconds(), text))
}
func page_fault(e any) {
	page_rest()
	line, where := 0, make([]uintptr, 64)
	frames := page_runtime.CallersFrames(where[:page_runtime.Callers(2, where)])
	for more := true; more && line == 0; {
		var f page_runtime.Frame
		f, more = frames.Next()
		if page_strings.HasSuffix(f.File, "main.go") && f.Line <= ${lines} {
			line = f.Line
		}
	}
	text := page_fmt.Sprint(e)
	if len(text) > 600 {
		text = text[:600]
	}
	page_say(page_fmt.Sprintf("!error %d %s", line, page_text(text)))
}

func page_more() bool {
	if page_line[page_at] == ',' {
		page_at++
	}
	if page_line[page_at] == ']' {
		page_at++
		return false
	}
	return true
}
func page_whole() int64 {
	minus := page_line[page_at] == '-'
	if minus {
		page_at++
	}
	var x int64
	for ; page_line[page_at] >= '0' && page_line[page_at] <= '9'; page_at++ {
		x = x*10 + int64(page_line[page_at]-'0')
	}
	if minus {
		return -x
	}
	return x
}
func page_int() int { return int(page_whole()) }
func page_double() float64 {
	start := page_at
	for page_line[page_at] != ',' && page_line[page_at] != ']' {
		page_at++
	}
	x, _ := page_strconv.ParseFloat(string(page_line[start:page_at]), 64)
	return x
}
func page_bool() bool {
	yes := page_line[page_at] == 't'
	if yes {
		page_at += 4
	} else {
		page_at += 5
	}
	return yes
}
func page_string() string {
	start, odd := page_at, false
	for page_at++; page_line[page_at] != '"'; page_at++ {
		if page_line[page_at] == '\\\\' {
			page_at++
			odd = true
		}
	}
	page_at++
	if !odd {
		return string(page_line[start+1 : page_at-1])
	}
	var s string
	page_json.Unmarshal(page_line[start:page_at], &s)
	return s
}
func page_char() byte {
	s := page_string()
	if s == "" {
		return ' '
	}
	return s[0]
}
func page_list[T any](one func() T) func() []T {
	return func() []T {
		all := []T{}
		for page_at++; page_more(); {
			all = append(all, one())
		}
		return all
	}
}

func page_text(s string) string {
	var out page_strings.Builder
	out.WriteByte('"')
	for _, c := range page_strings.ToValidUTF8(s, string(page_utf8.RuneError)) {
		if c == '"' || c == '\\\\' {
			out.WriteByte('\\\\')
			out.WriteRune(c)
		} else if c < 32 {
			page_fmt.Fprintf(&out, "\\\\u%04x", c)
		} else {
			out.WriteRune(c)
		}
	}
	out.WriteByte('"')
	return out.String()
}
func page_show(out []byte, x any) []byte {
	switch v := x.(type) {
	case nil:
		return append(out, "null"...)
	case int:
		return page_strconv.AppendInt(out, int64(v), 10)
	case bool:
		return page_strconv.AppendBool(out, v)
	case float64:
		if v-v != 0 {
			return append(out, "null"...)
		}
		return page_strconv.AppendFloat(out, v, 'g', -1, 64)
	case string:
		return append(out, page_text(v)...)
	case byte:
		return append(out, page_text(string([]byte{v}))...)
	case []int:
		out = append(out, '[')
		for i, y := range v {
			if i > 0 {
				out = append(out, ',')
			}
			out = page_strconv.AppendInt(out, int64(y), 10)
		}
		return append(out, ']')
${tree ? `	case *TreeNode:
		all, last := []*TreeNode{v}, 0
		for i := 0; i < len(all) && i < 400000; i++ {
			if all[i] != nil {
				last = i + 1
				all = append(all, all[i].Left, all[i].Right)
			}
		}
		out = append(out, '[')
		for i := 0; i < last; i++ {
			if i > 0 {
				out = append(out, ',')
			}
			if all[i] == nil {
				out = append(out, "null"...)
			} else {
				out = page_strconv.AppendInt(out, int64(all[i].Value), 10)
			}
		}
		return append(out, ']')
` : ''}${list ? `	case *ListNode:
		out = append(out, '[')
		for i := 0; v != nil && i < 250000; i, v = i+1, v.Next {
			if i > 0 {
				out = append(out, ',')
			}
			out = page_strconv.AppendInt(out, int64(v.Value), 10)
		}
		return append(out, ']')
` : ''}	}
	r := page_reflect.ValueOf(x)
	switch r.Kind() {
	case page_reflect.Slice, page_reflect.Array:
		out = append(out, '[')
		for i := 0; i < r.Len(); i++ {
			if i > 0 {
				out = append(out, ',')
			}
			out = page_show(out, r.Index(i).Interface())
		}
		return append(out, ']')
	}
	if text, err := page_json.Marshal(x); err == nil {
		return append(out, text...)
	}
	return append(out, page_text(page_fmt.Sprint(x))...)
}
`
const TREE = `func page_tree() *TreeNode {
	all := []*TreeNode{}
	page_at++
	for i := 0; page_more(); i++ {
		if page_line[page_at] == 'n' {
			page_at += 4
			continue
		}
		n := &TreeNode{Value: page_int()}
		if i > 0 {
			if up := all[(i-1)/2]; i%2 == 1 {
				up.Left = n
			} else {
				up.Right = n
			}
		}
		all = append(all, n)
	}
	if len(all) == 0 {
		return nil
	}
	return all[0]
}
`
const LIST = `func page_chain() *ListNode { return page_chained(page_list(page_int)(), -1) }
func page_chained(values []int, back int) *ListNode {
	all := make([]*ListNode, len(values))
	for i, v := range values {
		all[i] = &ListNode{Value: v}
		if i > 0 {
			all[i-1].Next = all[i]
		}
	}
	if back >= 0 {
		all[len(all)-1].Next = all[back]
	}
	if len(all) == 0 {
		return nil
	}
	return all[0]
}
func page_ring() *ListNode {
	page_at++
	page_more()
	values, back := page_list(page_int)(), -1
	page_more()
	if page_line[page_at] == 'n' {
		page_at += 4
	} else {
		back = page_int()
	}
	page_more()
	return page_chained(values, back)
}
`
const ONE = { int: 'page_int', long: 'page_whole', double: 'page_double', bool: 'page_bool', string: 'page_string', char: 'page_char', tree: 'page_tree', list: 'page_chain', ring: 'page_ring' }
const read = (t) => { const { base, depth } = typeOf(t); return `${'page_list('.repeat(depth)}${ONE[base]}${')'.repeat(depth)}()` }

export default function build({ problem, code }) {
  const { call } = problem, fields = fieldsOf(problem).map(([k, t]) => [`${k}_`, t]), names = fields.map(([k]) => k).join(', '), same = stays(problem), tree = uses(problem, 'tree'), list = uses(problem, 'list') || uses(problem, 'ring')
  const reads = (all, space) => all.map(([k, t]) => `${space}page_more()\n${space}${k} := ${read(t)}\n`).join('')
  const body = isClass(problem)
    ? `${reads(fields, '\t')}	out := []byte("=[")
	page_more()
	page_at++
	page_go()
	it := New${call.name}(${names})
	page_rest()
	for page_more() {
		page_at++
		page_more()
		verb := page_string()
		if len(out) > 2 {
			out = append(out, ',')
		}
${callsOf(doesOf(problem), (verb, takes, gives) => {
    const args = takes.map(([k, t]) => [`${k}_`, t]), run = `it.${FORMS.go.verb(verb)}(${args.map(([k]) => k).join(', ')})`
    return [`if verb == "${verb}" {`, ...reads(args, '\t').split('\n').filter(Boolean), '\tpage_go()', `\t${gives === 'void' ? '' : 'got := '}${run}`, '\tpage_rest()', `\tout = ${gives === 'void' ? 'append(out, "null"...)' : 'page_show(out, got)'}`, '}']
  }, '\t\t', ' else ')}
		page_more()
	}
	page_say(string(append(out, ']')))
`
    : `${reads(fields, '\t')}${same.map((k, i) => `	was${i} := string(page_show(nil, ${k}_))\n`).join('')}	page_go()
	got := ${call.name}(${names})
	page_rest()
${same.map((k, i) => `	if string(page_show(nil, ${k}_)) != was${i} {\n		page_say("~${k}")\n		return\n	}\n`).join('')}	page_say(string(page_show([]byte{'='}, got)))
`
  const head = HEAD.test(code) ? code.replace(HEAD, (_, before) => `${before}package main; ${IMPORTS}`) : `package main; ${IMPORTS}; ${code}`
  return `${head}

// ── Added by the page ──
${nodesOf('go', problem)}${PAGE(code.split('\n').length, tree, list)}${tree ? TREE : ''}${list ? LIST : ''}
func page_test() {
	defer func() {
		if e := recover(); e != nil {
			page_fault(e)
		}
	}()
${body}}
func main() {
	page_debug.SetMaxStack(64 << 20)
	page_os.Stdin, _ = page_os.Open(page_os.DevNull)
	page_next()
	page_token = page_strings.TrimSpace(string(page_line))
	page_put("ready")
	for page_next() {
		page_test()
	}
}
`
}
