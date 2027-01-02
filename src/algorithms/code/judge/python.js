// Python from 3.10 on, and PyPy. See code/judged.js for what goes in and out.
// The code travels as a text in the program, so that even a mistake in the spelling
// is found while the program runs, and the token is read before the first line of it.
import { doesOf, fieldsOf, isClass, snake, uses } from '../forms.js'
import python from '../langs/python.js'
import { stays } from './shared.js'

// Functions inside a function that call each other, or themselves, hold on to each other and to all lists around
// them, and Python sweeps such circles away only now and then. All tests run in one program, so without a sweep
// between them a right solution ends at 256 MB for what the tests before it have left there. It comes after each test
// of more than 2 ms: a shorter one can't leave much, and 24 sweeps in a row cost 14 ms and more. Their time
// belongs to `whole`, never to the solution.
const PAGE = (kit, code, call) => `import builtins, gc, io, json, os, sys, time


def _page():
    now, dumps, loads, sweep = time.perf_counter_ns, json.dumps, json.loads, gc.collect
    lines, token = os.fdopen(os.dup(0), "rb"), ""
    token = lines.readline().decode().strip()
    real = os.dup(1)
    sys.stdin = io.StringIO("")
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
    kit = {"__name__": "kit"}
    exec(${kit}, kit)
    call = loads(${call})
    plain = kit["plain"]
    spent = 0

    def put(text):
        for stream in (sys.stdout, sys.stderr):
            try:
                stream.flush()
            except BaseException:
                pass
        data = ("\\n@" + token + " " + text + "\\n").encode("utf-8", "replace")
        while data:
            data = data[os.write(real, data):]

    def no_input(*_):
        raise RuntimeError("input() has nothing to read here. The tests hand the values to your function.")

    def line_of(error):
        at, line = error.__traceback__, 0
        while at:
            if at.tb_frame.f_code.co_filename == "your-code":
                line = at.tb_lineno or 0
            at = at.tb_next
        return line

    def told(error):
        if isinstance(error, RecursionError):
            kind, text = "deep", ""
        elif isinstance(error, MemoryError):
            kind, text = "memory", ""
        elif isinstance(error, SyntaxError) and error.filename == "your-code":
            return "!compile %d %s" % (error.lineno or 0, dumps(str(error.msg)[:300]))
        else:
            try:
                words = str(error)
            except BaseException:
                words = ""
            kind, text = "error", (type(error).__name__ + (": " + words if words else ""))[:600]
        return "!%s %d %s" % (kind, line_of(error), dumps(text))

    def given(kind, value):
        if kind == "ring":
            return kit["ring_of"](value[0], value[1])
        if kind in ("tree", "list"):
            return kit[kind + "_of"](value)
        if kind == "double":
            return float(value)
        if kind.startswith(("tree", "list", "double")):
            return [given(kind[:-2], v) for v in value]
        return value

    def prepare():
        space = {"__name__": "__main__"}
        for name in ("TreeNode", "ListNode"):
            if name in kit:
                space[name] = kit[name]
        exec(compile(${code}, "your-code", "exec"), space)
        it = space.get(call["name"])
        if it is None and "calls" not in call and isinstance(space.get("Solution"), type):
            it = getattr(space["Solution"](), call["name"], None)
        return it

    def test(line):
        nonlocal spent
        data = loads(line)
        args = [given(kind, value) for (_, kind), value in zip(call["takes"], data)]
        if "calls" in call:
            steps = [(call["calls"][verb][0], [given(kind, v) for kind, v in zip(call["calls"][verb][1], rest)]) for verb, *rest in data[-1]]
            got = []
            start = now()
            try:
                one = it(*args)
                for verb, rest in steps:
                    got.append(getattr(one, verb)(*rest))
            finally:
                spent = now() - start
            return "=" + dumps(plain(got), separators=(",", ":"))
        held = [(key, x, dumps(plain(x))) for (key, _), x in zip(call["takes"], args) if key in call["stays"]]
        start = now()
        try:
            got = it(*args)
        finally:
            spent = now() - start
        for key, x, was in held:
            if dumps(plain(x)) != was:
                return "~" + key
        return "=" + dumps(plain(got), separators=(",", ":"))

    builtins.input = no_input
    try:
        it = prepare()
    except BaseException as error:
        return put("0 0 " + told(error))
    if not callable(it):
        return put('0 0 !missing 0 ""')
    put("ready")
    while True:
        line = lines.readline()
        since, spent = now(), 0
        if len(line) < 2:
            return
        try:
            text = test(line)
        except BaseException as error:
            text = told(error)
        line = None
        if now() - since > 2000000:
            sweep()
        put("%d %d %s" % (spent // 1000, (now() - since) // 1000, text))


_page()
`

export default function build({ problem, code }) {
  const { call } = problem, P = python.parts, tree = uses(problem, 'tree'), ring = uses(problem, 'ring'), list = ring || uses(problem, 'list')
  const kit = [tree && P.tree, list && P.list, tree && P.treeOf, list && P.listOf, ring && P.ringOf, P.plain].filter(Boolean).join('\n')
  const told = { name: isClass(problem) ? call.name : snake(call.name), takes: fieldsOf(problem), stays: stays(problem), ...(isClass(problem) && { calls: Object.fromEntries(doesOf(problem).map(([verb, takes]) => [verb, [snake(verb), takes.map(([, t]) => t)]])) }) }
  return PAGE(words(kit), words(code), words(JSON.stringify(told)))
}
// A text of JSON is a text of Python too, if letters outside of ASCII are written as \\u…
const words = (text) => JSON.stringify(text).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`).replace(/(?:\\u[d][89ab]\w\w\\u[d][c-f]\w\w)/g, (pair) => `\\U${JSON.parse(`"${pair}"`).codePointAt(0).toString(16).padStart(8, '0')}`)
