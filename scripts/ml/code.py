"""Runs the Python code of a model page and gives back what it made.

stdin: a JSON list of { name, code }. stdout, last line: a list of { name, X, y, answer, seconds } or { name, error }.
Each piece runs in a namespace of its own, in an empty folder, at low priority and with two threads. test-ml.mjs compares the answers with model.js.
"""
import os
for name in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ.setdefault(name, '2')
if os.name == 'nt':
    import ctypes
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x40)
import contextlib
import io
import json
import sys
import tempfile
import time
import traceback
import warnings


def plain(v):
    if v is None:
        return None
    if hasattr(v, 'detach'):
        v = v.detach().cpu().numpy()
    if hasattr(v, 'toarray'):
        v = v.toarray()
    return v.tolist() if hasattr(v, 'tolist') else v


def run(piece):
    space, out = {'__name__': '__main__'}, io.StringIO()
    begin = time.process_time()
    try:
        with warnings.catch_warnings(record=True) as heard, contextlib.redirect_stdout(out):
            warnings.simplefilter('always')
            warnings.filterwarnings('ignore', message='The pynvml package is deprecated')      # torch itself says this at import, not the page's code
            exec(compile(piece['code'], f"{piece['name']}.py", 'exec'), space)
        if 'answer' not in space:
            return {'name': piece['name'], 'error': 'the code leaves no variable called answer'}
        return {'name': piece['name'], 'X': plain(space.get('X')), 'y': plain(space.get('y')), 'answer': plain(space['answer']),
                'seconds': time.process_time() - begin, 'printed': out.getvalue()[-2000:], 'warnings': sorted({str(w.message)[:200] for w in heard})}
    except BaseException as e:
        where = [f for f in traceback.extract_tb(e.__traceback__) if f.filename.endswith(f"{piece['name']}.py")]
        return {'name': piece['name'], 'error': f"line {where[-1].lineno if where else '?'}: {type(e).__name__}: {e}"[:600]}


if __name__ == '__main__':
    pieces = json.load(sys.stdin)
    with tempfile.TemporaryDirectory() as folder:
        home = os.getcwd()
        os.chdir(folder)
        done = [run(p) for p in pieces]
        os.chdir(home)
    print()
    print(json.dumps(done))
