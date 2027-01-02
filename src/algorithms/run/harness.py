import builtins, gc, json, sys, time


def _harness():
    # Ours from the start: nobody's code can switch the sweep off.
    dumps, loads, now, collect = json.dumps, json.loads, time.perf_counter, gc.collect
    first = dict(builtins.__dict__)
    modules = dict(sys.modules)
    path = list(sys.path)
    state = {}

    class Loud(BaseException):
        pass

    class Out:
        encoding, errors = "utf-8", "replace"

        def __init__(self, room):
            self.parts, self.room = [], room

        def write(self, text):
            text = str(text)
            if len(text) > self.room:
                self.parts.append(text[: max(0, self.room)])
                self.room = -1
                raise Loud()
            self.room -= len(text)
            self.parts.append(text)
            return len(text)

        def flush(self):
            pass

        def isatty(self):
            return False

        def text(self):
            return "".join(self.parts)

    def no_input(*_):
        raise RuntimeError("input() has nothing to read here. The tests hand the values to your function.")

    def line_of(error):
        at, line = error.__traceback__, None
        while at:
            if at.tb_frame.f_code.co_filename == "your-code":
                line = at.tb_lineno
            at = at.tb_next
        return line

    def told(error):
        if isinstance(error, Loud):
            return {"fault": "loud"}
        if isinstance(error, KeyboardInterrupt):
            return {"fault": "slow", "line": line_of(error)}
        if isinstance(error, RecursionError):
            return {"fault": "deep", "line": line_of(error)}
        if isinstance(error, MemoryError):
            return {"fault": "memory", "line": line_of(error)}
        if isinstance(error, SyntaxError) and error.filename == "your-code":
            return {"fault": "spelling", "text": str(error.msg)[:300], "line": error.lineno}
        try:
            words = str(error)
        except BaseException:
            words = ""
        return {"fault": "error", "text": (type(error).__name__ + (": " + words if words else ""))[:600], "line": line_of(error)}

    def clean():
        for name in list(sys.modules):
            if name not in modules:
                del sys.modules[name]
        sys.modules.update(modules)
        sys.path[:] = path
        sys.setrecursionlimit(1000)
        for name in list(builtins.__dict__):
            if name not in first:
                del builtins.__dict__[name]
        builtins.__dict__.update(first)
        builtins.input = no_input
        for name in ("js", "pyodide_js", "pyodide", "pyodide.http", "pyodide.code", "pyodide.ffi", "_pyodide", "_pyodide_core", "micropip", "subprocess", "webbrowser"):
            sys.modules[name] = None

    def guarded(work):
        out = sys.stdout = sys.stderr = Out(state["output"])
        try:
            answer = work()
        except BaseException as error:
            answer = told(error)
        finally:
            sys.stdout, sys.stderr = sys.__stdout__, sys.__stderr__
        answer["printed"] = out.text()
        return dumps(answer)

    # Functions inside a function that call each other, or themselves, hold on to each other and to all lists around them.
    # Python sweeps such circles away only now and then, and a right solution would pay for what the tests before it have left.
    def sweep():
        for name in ("args", "steps", "held", "got"):
            state.pop(name, None)
        collect()

    def prepare(text):
        clean()
        state.clear()
        sweep()
        state.update(loads(text))

        def work():
            kit = {"__name__": "kit"}
            exec(state["support"], kit)
            space = {"__name__": "__main__"}
            for name in ("TreeNode", "ListNode"):
                if name in kit:
                    space[name] = kit[name]
            exec(compile(state["code"], "your-code", "exec"), space)
            it, call = space.get(state["call"]["name"]), state["call"]
            # As on the platforms where a solution stands in a class of its own.
            if it is None and not call.get("calls") and isinstance(space.get("Solution"), type):
                it = getattr(space["Solution"](), call["name"], None)
            state["kit"], state["it"] = kit, it
            state["inputs"] = [dumps(x) for x in state["inputs"]]
            return {} if callable(state["it"]) else {"fault": "missing"}

        return guarded(work)

    def given(kind, value):
        if kind == "ring":
            return state["kit"]["ring_of"](value["cells"], value["back"])
        if kind == "double":
            return float(value)
        if kind.endswith("[]") and kind.startswith(("tree", "list", "double")):
            return [given(kind[:-2], v) for v in value]
        return state["kit"][kind + "_of"](value) if kind in ("tree", "list") else value

    # A test is made, called and looked at in three steps, so that only the call is timed.
    def ready(i, first=True):
        def work():
            call, data, plain = state["call"], loads(state["inputs"][i]), state["kit"]["plain"]
            args = [given(kind, data[key]) for key, kind in call["takes"]]
            state["args"] = args
            if call.get("calls"):
                state["steps"] = [(call["does"][verb], rest) for verb, *rest in data[call["calls"]]]
            elif first:
                state["held"] = [(key, x, dumps(plain(x))) for (key, _), x in zip(call["takes"], args) if key in call["stays"]]
            return {}

        # Not after a call of 2 ms or less: it can't leave much, and a sweep takes longer than it did.
        if state.get("spent", 0) > 2:
            sweep()
        state["spent"] = 0
        return guarded(work)

    def call():
        it, args, steps = state["it"], state["args"], state.get("steps")

        def work():
            start = now()
            try:
                if steps is None:
                    got = it(*args)
                else:
                    one, got = it(*args), []
                    for verb, rest in steps:
                        got.append(getattr(one, verb)(*rest))
            finally:
                state["spent"] = (now() - start) * 1000
            state["got"] = got
            return {}

        return guarded(work)

    # The same test so many times, each with an input of its own. For calls that are too short for the clock.
    def often(i, many):
        def work():
            runs = []
            for _ in range(many):
                ready(i, False)
                runs.append((state["args"], state.get("steps")))
            it = state["it"]
            start = now()
            for args, steps in runs:
                if steps is None:
                    it(*args)
                else:
                    one = it(*args)
                    for verb, rest in steps:
                        getattr(one, verb)(*rest)
            state["spent"] = (now() - start) * 1000 / many
            return {}

        return guarded(work)

    def size(i):
        return len(state["inputs"][i])

    def look():
        def work():
            plain, got = state["kit"]["plain"], state["got"]
            text = dumps(plain(got) if state.get("steps") is None else [plain(x) for x in got], separators=(",", ":"))
            if len(text) > state["answer"]:
                return {"fault": "loud"}
            return {"text": text, "changed": next((key for key, x, was in state.get("held", ()) if dumps(plain(x)) != was), None)}

        return guarded(work)

    def spent():
        return state["spent"]

    return prepare, ready, call, often, size, look, spent


prepare, ready, call, often, size, look, spent = _harness()
del _harness
