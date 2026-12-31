# Runs Python solutions line by line and holds the steps of their pages against it.
# scripts/check-lit-lines.mjs calls it with a list of approaches and says what the
# finds mean: python lit-lines.py jobs.json
#
# Nobody writes down which moment of the run a step shows, so that is looked for: the
# moments that go forward and fit the lit lines and the shown values best.
import ast, contextlib, io, json, re, sys

ENDLESS = 3000000   # lines of a run
MOST = 1500000      # moments of a run times steps of its page


class TooLong(Exception):
    pass


def plain(v):
    if isinstance(v, float):
        return v == v and abs(v) != float('inf')
    return isinstance(v, (int, bool)) or isinstance(v, str) and len(v) <= 40


def comparable(a, b):
    return a is not HIDDEN and isinstance(a, str) == isinstance(b, str) and isinstance(a, bool) == isinstance(b, bool)


def same(a, b):
    if isinstance(a, float) or isinstance(b, float):   # steps show rounded numbers
        return abs(a - b) < 0.06
    return a == b


HIDDEN = object()
JUMPS = (ast.Return, ast.Continue, ast.Break, ast.Raise)


def lines_of(nodes):
    return {l for n in nodes for l in range(n.lineno, n.end_lineno + 1)}


def read_code(code):
    """For each line the lines that count as running it, and the either-ors: two sets of lines, never both in one go."""
    counts, either = {}, []

    def block(body):
        for i, node in enumerate(body):
            inner = [getattr(node, k) for k in ('body', 'orelse', 'finalbody') if isinstance(getattr(node, k, None), list) and getattr(node, k)]
            inner += [h.body for h in getattr(node, 'handlers', [])]
            first = min((b[0].lineno for b in inner), default=node.end_lineno + 1)
            head = set(range(node.lineno, max(first, node.lineno + 1)))
            for l in head:
                counts[l] = head
            for b in inner:
                block(b)
                # A line with only else: or try: never runs. It counts with the first line below it.
                for l in range(max((x for x in counts if x < b[0].lineno), default=0) + 1, b[0].lineno):
                    counts[l] = {b[0].lineno}
            if isinstance(node, ast.If):
                yes, no = lines_of(node.body), lines_of(node.orelse)
                if isinstance(node.body[-1], JUMPS):
                    no |= lines_of(body[i + 1:])
                if no:
                    either.append((yes, no))

    block(ast.parse(code).body)
    return counts, either


def run(job, call, wanted, lit):
    """The moments of a run as [line, values before, values after], and all lines that ran.
    Only moments with a lit line or a new value are kept: some runs have a million lines."""
    env, moments, state, ran, total = {'__name__': 'solution'}, [], {}, set(), 0

    def look(frame):
        own = frame.f_locals
        for name, py in wanted.items():
            if py in own:
                state[name] = own[py] if plain(own[py]) else HIDDEN
            elif 'self' in own and hasattr(own['self'], py):
                v = getattr(own['self'], py)
                state[name] = v if plain(v) else HIDDEN
        return dict(state)

    def note(line, now):
        ran.add(line)
        if len(moments) > 1 and moments[-1][0] not in lit and moments[-1][1] == moments[-1][2] == moments[-2][2]:
            moments.pop()
        moments.append([line, now, now])

    def trace(frame, event, _):
        nonlocal total
        if frame.f_code.co_filename != 'solution':
            return None
        total += 1
        if total > ENDLESS:
            raise TooLong
        if event == 'exception':
            return trace
        up = frame.f_back
        inside = up is not None and up.f_code.co_filename == 'solution'
        if event == 'call' and inside:
            look(up)
        now = look(frame)
        if moments:
            moments[-1][2] = now
        note(frame.f_lineno, now)
        # A line that gives back runs until now, and so does the line that called.
        if event == 'return' and inside:
            note(up.f_lineno, look(up))
        return trace

    first, value = call
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(job['support'], 'support', 'exec'), env)
            sys.settrace(trace)
            exec(compile(job['code'], 'solution', 'exec'), env)
            exec(compile(first, 'call', 'exec'), env)
            got = eval(compile(value, 'call', 'eval'), env)
            if hasattr(got, '__next__'):
                list(got)
    finally:
        sys.settrace(None)
    return moments, ran


def place(steps, moments, counts, marks, wanted):
    """The moment each step shows, how lines ran, and the values: times 2k and 2k + 1 are the start and end of moment k."""
    times, last = 2 * len(moments), {}
    for l in {l for s in steps for m in s['at'] for l in marks.get(m, [])}:
        as_one, at, row = counts.get(l, {l}), -1, []
        for k, (line, _, _) in enumerate(moments):
            if line in as_one:
                at = 2 * k
            row += [at, at]
        last[l] = row
    values = {n: [v.get(n, HIDDEN) for _, before, after in moments for v in (before, after)] for n in wanted}
    values = {n: v for n, v in values.items() if any(x is not HIDDEN for x in v)}
    costs, back = [0.0] * (times + 1), []
    for s in steps:
        best, least, whence = (1e9, 0), [0.0] * (times + 1), [0] * (times + 1)
        for x in range(times + 1):
            if costs[x] <= best[0]:
                best = (costs[x], x)
            least[x], whence[x] = best
        groups = [g for g in (marks.get(m, []) for m in s['at']) if g]
        shown = [(values[n], v) for n, v in s['vars'].items() if n in values]
        now, came = [1e9] * (times + 1), [0] * (times + 1)
        for t in range(times):
            runs = [[last[l][t] for l in g] for g in groups]
            wrong = sum(comparable(row[t], v) and not same(row[t], v) for row, v in shown)
            for begin in {t, *(r for g in runs for r in g if 0 <= r < t)}:
                cost = least[begin] + wrong
                for g in runs:
                    idle = sum(r < begin for r in g)
                    if idle:
                        cost += 3 if idle == len(g) else 0.5 * idle
                if cost < now[t + 1]:
                    now[t + 1], came[t + 1] = cost, whence[begin]
            if not groups and costs[t + 1] + wrong < now[t + 1]:   # it lights nothing, so it may stay at the moment before
                now[t + 1], came[t + 1] = costs[t + 1] + wrong, t + 1
        costs = now
        back.append(came)
    x, ends = min(range(times + 1), key=lambda i: costs[i]), []
    for came in reversed(back):
        ends.append(x - 1)
        x = came[x]
    return ends[::-1], last, values


def check(job):
    counts, either = read_code(job['code'])
    marks, src, finds, sides = job['marks'], job['code'].split('\n'), [], {}
    text = lambda l: src[l - 1].strip()[:70]
    for call in job['calls']:
        steps, ex = call['steps'], call['ex']
        names = {n for s in steps for n in s['vars']}
        wanted = {n: re.sub('[A-Z]', lambda m: '_' + m[0].lower(), n) for n in names}
        lit = {x for s in steps for m in s['at'] for l in marks.get(m, []) for x in counts.get(l, {l})}
        try:
            moments, ran = run(job, call['call'], wanted, lit)
        except TooLong:
            finds.append(['long', ex, 0, '', ''])
            continue
        for i, s in enumerate(steps):
            for m in s['at']:
                if marks.get(m) and not any(counts.get(l, {l}) & ran for l in marks[m]):
                    finds.append(['never', ex, i + 1, m, text(marks[m][0])])
        if len(moments) * len(steps) > MOST:
            finds.append(['long', ex, 0, '', ''])
            continue
        ends, last, values = place(steps, moments, counts, marks, wanted)
        for i, (s, t) in enumerate(zip(steps, ends)):
            begin, stop = (ends[i - 1] if i else -1) + 1, ends[i + 1] if i + 1 < len(ends) else 2 * len(moments) - 1
            lit = {l: last[l][t] >= begin for m in s['at'] for l in marks.get(m, [])}
            for e, (yes, no) in enumerate(either):
                a, b = [l for l in lit if l in yes], [l for l in lit if l in no]
                if a and b and any(lit[l] for l in a + b):
                    of = [m for m in s['at'] if {*a, *b} & set(marks.get(m, []))]
                    both = [m for m in of if set(a) & set(marks[m]) and set(b) & set(marks[m])]
                    one = sides.setdefault((e, '+'.join(both or of)), [])
                    if any(lit[l] for l in a) and any(lit[l] for l in b):
                        one.append(None)
                    else:
                        one.append([ex, i + 1, f'{text(a[0])}  or  {text(b[0])}'])
            for n, v in s['vars'].items():
                row = values.get(n)
                if not row or not comparable(row[t], v) or same(row[t], v):
                    continue
                q = next((q for q in range(t + 1, stop + 1) if comparable(row[q], v) and same(row[q], v)), None)
                if q is not None and not any(moments[q // 2][0] in counts.get(l, {l}) for l in lit):
                    finds.append(['early', ex, i + 1, n, f'shows {json.dumps(v)}, is {json.dumps(row[t])} until: {text(moments[q // 2][0])}'])
    # A step may tell of several rounds in which both sides ran. That is fine when most steps with this mark do.
    for (_, name), steps in sides.items():
        alone = [x for x in steps if x]
        if len(alone) * 2 > len(steps):
            ex, step, what = alone[0]
            finds.append(['both', ex, step, name, f'{what}  ({len(alone)} of {len(steps)} steps)'])
    return finds


for job in json.load(open(sys.argv[1], encoding='utf-8')):
    try:
        finds = check(job)
    except Exception as e:
        finds = [['broken', 0, 0, '', repr(e)[:200]]]
    print(json.dumps([job['slug'], job['way'], finds]), flush=True)
