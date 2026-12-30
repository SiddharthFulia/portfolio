# Runs a visitor's program line by line and notes every variable. Lives inside
# trace.worker.js. Whatever the program breaks in here is gone with its worker.
import io, json, sys

STEPS, LETTERS, SHOWN = 5000, 4_000_000, 20_000   # steps, letters of all values together, letters printed


class Full(BaseException):
    """Ends the program at a limit. Not an Exception, so an ordinary `except` lets it through."""


class Output(io.StringIO):
    def write(self, text):
        return super().write(text) if self.tell() <= SHOWN else len(text)


def show(value):
    try:
        text = repr(value)
    except Exception:
        text = f"<{type(value).__name__}>"
    return text if len(text) <= 100 else text[:97] + "..."


def trace(source):
    frames, room = [], LETTERS

    def note(frame, event, arg):
        nonlocal room
        if frame.f_code.co_filename != "<user>":
            return note if event == "call" else None
        if len(frames) >= STEPS or room <= 0:
            raise Full()
        values = {str(k): show(v) for k, v in list(frame.f_locals.items())[:64] if not (str(k).startswith("__") and str(k).endswith("__"))}
        room -= sum(map(len, values.values())) + 100
        step = {"line": frame.f_lineno, "event": event, "locals": values}
        if event == "return":
            step["return"] = show(arg)
        elif event == "exception":
            step["exception"] = show(arg[1])
        frames.append(step)
        return note

    printed, real, dumps = Output(), sys.stdout, json.dumps
    code = compile(source, "<user>", "exec")
    sys.stdout = printed
    try:
        sys.settrace(note)
        exec(code, {"__name__": "__main__"})
    except (Full, SystemExit):
        pass
    except Exception as error:
        line, at = 0, error.__traceback__
        while at:
            if at.tb_frame.f_code.co_filename == "<user>":
                line = at.tb_lineno
            at = at.tb_next
        frames.append({"line": line, "event": "exception", "locals": {}, "exception": show(error)})
    finally:
        sys.settrace(None)
        sys.stdout = real
    return dumps({"frames": frames, "output": printed.getvalue()[:SHOWN + 1], "capped": len(frames) >= STEPS or room <= 0})
