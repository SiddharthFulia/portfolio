// Python in the browser: does one test pay for what the tests before it have left behind?
//
//   node scripts/test-python-here.mjs        needs `python`, no browser and no build
//
// src/algorithms/run/harness.py runs in ordinary Python here. In the browser all tests share one memory, so what a
// right solution leaves has to be gone before the next test, also when the same call is timed several times.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HARNESS = fileURLToPath(new URL('../src/algorithms/run/harness.py', import.meta.url))
const TRY = `
import json, sys
space = {"__name__": "harness"}
exec(compile(open(sys.argv[1], encoding="utf8").read(), "harness", "exec"), space)
code = '''
import gc, time
from weakref import ref
gc.collect = lambda *a: 0  # nobody's solution can switch the sweep off
before = []
class Row:
    pass
def rows_left(ms):
    left, row = sum(r() is not None for r in before), Row()
    before.append(ref(row))
    end = time.perf_counter() + ms / 1000
    while time.perf_counter() < end:
        pass
    def walk(k):
        return row if k == 0 else walk(k - 1)
    walk(3)
    return left
'''
def step(name, *given):
    said = json.loads(space[name](*given))
    assert not said.get("fault"), said
    return said
job = {"code": code, "support": "def plain(x):\\n    return x\\n", "call": {"name": "rows_left", "takes": [["ms", "int"]], "stays": []}, "inputs": [{"ms": 5}] * 6, "output": 10000, "answer": 10000}
left = []
step("prepare", json.dumps(job))
for i in range(6):
    step("ready", i)
    step("call")
    left.append(int(step("look")["text"]))
for _ in range(4):
    step("often", 0, 1)
step("ready", 0)
step("call")
print(json.dumps({"tests": left, "timed": int(step("look")["text"])}))
`
const { status, stdout, stderr } = spawnSync('python', ['-I', '-c', TRY, HARNESS], { encoding: 'utf8', timeout: 20000, windowsHide: true })
assert.equal(status, 0, stderr)
const { tests, timed } = JSON.parse(stdout)
assert.deepEqual(tests, [0, 0, 0, 0, 0, 0], 'no test finds what the tests before it have left')
assert.equal(timed, 0, 'and nothing stays of a call that was timed again')
console.log('All right: nothing of a test is left when the next one begins.')
