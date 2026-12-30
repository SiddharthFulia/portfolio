import builtins, json, sys


def _harness():
    dumps, loads = json.dumps, json.loads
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

    def prepare(text):
        clean()
        state.clear()
        state.update(loads(text))

        def work():
            kit = {"__name__": "kit"}
            exec(state["support"], kit)
            space = {"__name__": "__main__"}
            for name in ("TreeNode", "ListNode"):
                if name in kit:
                    space[name] = kit[name]
            exec(compile(state["code"], "your-code", "exec"), space)
            state["kit"], state["it"] = kit, space.get(state["call"]["name"])
            return {} if callable(state["it"]) else {"fault": "missing"}

        return guarded(work)

    def given(kind, value):
        if kind == "ring":
            return state["kit"]["ring_of"](value["cells"], value["back"])
        if kind.endswith("[]") and kind.startswith(("tree", "list")):
            return [given(kind[:-2], v) for v in value]
        return state["kit"][kind + "_of"](value) if kind in ("tree", "list") else value

    def one(i):
        def work():
            call, data, plain = state["call"], state["inputs"][i], state["kit"]["plain"]
            args = [given(kind, data[key]) for key, kind in call["takes"]]
            held = [(key, x, dumps(plain(x))) for (key, _), x in zip(call["takes"], args) if key in call["stays"]]
            it = state["it"](*args)
            if call.get("calls"):
                got = [plain(getattr(it, call["does"][verb])(*rest)) for verb, *rest in data[call["calls"]]]
            else:
                got = plain(it)
            text = dumps(got, separators=(",", ":"))
            if len(text) > state["answer"]:
                return {"fault": "loud"}
            return {"text": text, "changed": next((key for key, x, was in held if dumps(plain(x)) != was), None)}

        return guarded(work)

    return prepare, one


prepare, one = _harness()
del _harness
