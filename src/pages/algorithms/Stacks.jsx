// Stacks — push / pop / peek + a live bracket-matching demo.
//
// Left panel: vertical stack of tiles that animates in / out
// from the top. Right panel: an editable input where each
// character streams through a bracket-matcher, showing the
// stack state after every push / pop.
//
// Correctness:
//   - Bracket matcher opens on { [ (, closes on } ] )
//     — the closer must match the top of the stack or it's a mismatch
//     — trailing openers = unbalanced
//     — a valid string leaves the stack empty
//   - Every push emits an "expand" frame, every pop emits a "collapse"
//     frame with a match badge (ok / mismatch)

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Now, Facts, Fact, MultiLangCode, ComplexityTable,
  RealWorldCard,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { STACK_CORE_CODE, STACK_BRACKETS_CODE, STACK_CORE_SAMPLES, STACK_BRACKETS_SAMPLES } from './code/Stacks'

const OPEN = { '(': ')', '[': ']', '{': '}' }
const CLOSE = { ')': '(', ']': '[', '}': '{' }
const CAP = 10

// `line` on each frame is the 0-indexed pseudocode line it shows.
function planBracketMatch(input) {
  const frames = [{ stack: [], msg: 'The stack is empty. Read the text from left to right.', ok: true, input, line: 1 }]
  const stack = []
  let ok = true
  let err = null
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (OPEN[c]) {
      stack.push(c)
      frames.push({ stack: [...stack], msg: `${c} opens something, so it goes on top of the stack.`, ok, cursor: i, input, line: 4 })
    } else if (CLOSE[c]) {
      const top = stack[stack.length - 1]
      if (top === CLOSE[c]) {
        stack.pop()
        frames.push({ stack: [...stack], msg: `${c} closes the ${top} on top, so take that off.`, ok, cursor: i, match: 'ok', input, line: 8 })
      } else {
        ok = false
        err = top ? `${c} does not fit ${top}, the last one that was opened.` : `${c} closes something, but nothing is open.`
        frames.push({ stack: [...stack], msg: err, ok: false, cursor: i, match: 'bad', input, line: 7 })
        break
      }
    }
  }
  if (ok && stack.length > 0) {
    ok = false
    frames.push({ stack: [...stack], msg: `The text is over, but ${stack.length === 1 ? 'one bracket is' : `${stack.length} brackets are`} still open.`, ok: false, input, line: 9 })
  } else if (ok) {
    frames.push({ stack: [...stack], msg: 'The stack is empty again: every bracket has its partner.', ok: true, input, line: 9 })
  }
  return frames
}

function planPush(stack, v) {
  if (stack.length === CAP) return [{ stack: [...stack], msg: `The stack is full: ${CAP} is all it holds here.`, ok: false, line: 1 }]
  const s2 = [...stack, v]
  return [
    { stack: [...stack], msg: `${v} is to go on top.`, line: 0 },
    { stack: s2, msg: `${v} is on top now. The stack holds ${s2.length}.`, cursor: s2.length - 1, line: 2 },
  ]
}
function planPop(stack) {
  if (stack.length === 0) return [{ stack: [], msg: 'The stack is empty, so there is nothing to take.', ok: false, line: 6 }]
  const s2 = [...stack]
  const v = s2.pop()
  return [
    { stack: [...stack], msg: `Take ${v}, the one on top. The others are out of reach.`, cursor: stack.length - 1, line: 5 },
    { stack: s2, msg: s2.length ? `${v} is gone, and ${s2[s2.length - 1]} is on top now.` : 'The stack is empty now.', line: 7 },
  ]
}
function planPeek(stack) {
  if (stack.length === 0) return [{ stack: [], msg: 'The stack is empty, so nothing is on top.' }]
  return [{ stack: [...stack], msg: `On top is ${stack[stack.length - 1]}. It stays there.`, cursor: stack.length - 1 }]
}

function StackViz({ frame, mode }) {
  if (!frame) return null
  const { stack, cursor, input = '' } = frame
  return (
    <div className="flex w-full flex-col items-center justify-end py-4">
      <div className="relative flex w-56 max-w-full flex-col-reverse items-stretch rounded-b-3xl border-x-2 border-b-2 border-ink-1/25 bg-ink-1/[0.03] p-1.5 min-h-[296px] [@media(max-height:500px)]:min-h-[220px]">
        <AnimatePresence mode="popLayout">
          {stack.map((v, i) => {
            const isTop = i === stack.length - 1
            return (
              <motion.div
                key={`${i}-${v}`}
                layout
                initial={{ opacity: 0, y: -30, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -30, scale: 0.85 }}
                transition={{ type: 'spring', stiffness: 240, damping: 22 }}
                className="my-1 rounded-xl border-2 py-2.5 text-center font-mono text-xl [@media(max-height:500px)]:py-1"
                style={{
                  background: isTop ? 'var(--hot)' : 'var(--cell)',
                  borderColor: isTop ? 'var(--accent)' : 'var(--cell-line)',
                  color: isTop ? 'var(--cell-ink)' : 'var(--cell-ink)',
                }}
              >
                {v}
              </motion.div>
            )
          })}
        </AnimatePresence>
        {stack.length === 0 && (
          <div className="py-10 text-center text-base text-ink-2">Empty</div>
        )}
      </div>
      {/* its room is there from the start: the example that opens the page needs it */}
        <div className="mt-5 min-h-[32px] max-w-full break-all text-center font-mono text-2xl tracking-wider text-ink-1">
          {mode === 'brackets' && input.split('').map((c, i) => (
            <span
              key={i}
              className={`px-0.5 ${i === cursor ? 'bg-accent/30 text-ink-1 rounded' : ''}`}
            >
              {c}
            </span>
          ))}
        </div>
      <Facts><Fact label="Height">{stack.length}</Fact><Fact label="On top">{stack[stack.length - 1] ?? '–'}</Fact></Facts>
    </div>
  )
}

export default function Stacks() {
  const [stack, setStack] = useState([12, 34, 55])
  const [pushVal, setPushVal] = useState('99')
  const [brackets, setBrackets] = useState('({[()]})[]')
  const [mode, setMode] = useState('stack') // stack | brackets
  const [frames, setFrames] = useState([{ stack: [12, 34, 55], msg: 'Press Play for an example, or try it yourself.' }])

  const engine = useStepEngine({ frames, demo: () => doBracket() })
  const current = frames[engine.i]

  const activeLine = current?.line ?? -1

  const doPush = () => {
    const v = pushVal.trim()
    const plan = v ? planPush(stack, v) : [{ stack, msg: 'Type a value first.', ok: false }]
    setStack(plan[plan.length - 1].stack)
    setFrames(plan); setMode('stack'); engine.reset()
  }
  const doPop = () => {
    const plan = planPop(stack)
    setStack(plan[plan.length - 1].stack)
    setFrames(plan); setMode('stack'); engine.reset()
  }
  const doPeek = () => {
    setFrames(planPeek(stack))
    setMode('stack'); engine.reset()
  }
  const doBracket = () => {
    setFrames(planBracketMatch(brackets))
    setMode('brackets'); engine.reset()
  }
  const doReset = () => {
    setStack([12, 34, 55])
    setFrames([{ stack: [12, 34, 55], msg: 'Back at the beginning.' }])
    setMode('stack'); engine.reset()
  }

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <StackViz frame={current} mode={mode} />
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="Push" quiet>
            <TextInput value={pushVal} onChange={setPushVal} name="value" maxLength={12} />
            <Button onClick={doPush}>Push</Button>
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Button onClick={doPop}>Pop</Button>
            <Button onClick={doPeek}>Peek</Button>
          </div>

          <Field label="Bracket matcher" quiet>
            <TextInput value={brackets} onChange={setBrackets} placeholder="({[()]})" maxLength={60} />
            <Button onClick={doBracket}>
              Check
            </Button>
          </Field>

          <Button variant="subtle" onClick={doReset}>Start over</Button>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>stack</b> is a LIFO (Last-In-First-Out) collection. Only two
          things happen: <code>push</code> puts something on top,{' '}
          <code>pop</code> takes the top thing off. Both are O(1) because
          there's no searching — you always touch the top.
        </p>
        <p>
          Stacks show up everywhere execution "nests." Function calls stack:
          each call pushes a frame with its locals, each return pops one.
          Undo/redo stacks a history of commands. Expression parsing stacks
          the operators until enough operands appear. Backtracking search
          (DFS, Sudoku, regex) is a stack in disguise.
        </p>
        <p>
          <b>Bracket matching</b> is the canonical stack demo. Walk the string:
          push every opener, and when you see a closer, pop and check.
          If the pop doesn't match — invalid. If the stack is non-empty at the
          end — unbalanced.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Invariant:</b> <code>top</code> always points at the last pushed
          element; <code>top = -1</code> means empty.</li>
          <li><b>Edge cases:</b> pop on empty is "underflow" — return null or throw;
            fixed-size stacks also have "overflow" when push exceeds capacity.</li>
        </ul>
      </ExplanationBlock>

      <MultiLangCode
        title={mode === 'brackets' ? 'Implementation — bracket matcher' : 'Implementation — stack ops'}
        code={mode === 'brackets' ? STACK_BRACKETS_CODE : STACK_CORE_CODE}
        samples={mode === 'brackets' ? STACK_BRACKETS_SAMPLES : STACK_CORE_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'push', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'pop', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'peek', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
        { op: 'search', best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          The CPU's <b>call stack</b> is literally an array-backed stack — that's
          why a runaway recursion throws "stack overflow." Undo/redo in every
          editor is two stacks (or one stack + a redo pointer). Shunting-yard
          expression parsers push operators. Postfix (RPN) calculators use a
          value stack. DFS = a stack instead of a queue. And every compiler
          uses a symbol-table stack to track lexical scopes.
        </p>
      </RealWorldCard>
    </>
  )
}
