import { useState, useEffect, useRef } from 'react'
import { ROLE } from '../data/heads'

const COMMANDS = [
  { prompt: '$ ', cmd: 'whoami', output: `Siddharth Fulia, ${ROLE}` },
  { prompt: '$ ', cmd: 'cat skills.txt', output: 'React · Node.js · Python · Three.js · Docker · AWS · MongoDB · PostgreSQL' },
  { prompt: '$ ', cmd: 'git log --oneline -3', output: 'a1b2c3d Add 3D portfolio with Three.js\ne4f5g6h Build NASA Science Explorer\n7h8i9j0 Deploy face detection + YOLO' },
  { prompt: '$ ', cmd: 'docker ps', output: 'CONTAINER   IMAGE          STATUS\nsid-be      node:22        Up 24h\nface-svc    python:3.10    Up 24h' },
  { prompt: '$ ', cmd: 'python train.py --model yolov8n', output: 'Epoch 1/50 ██████████ loss: 0.042 mAP: 0.89\nTraining complete. Model saved.' },
  { prompt: '$ ', cmd: 'kubectl get pods', output: 'NAME              READY   STATUS    AGE\nportfolio-web     1/1     Running   7d\napi-server        1/1     Running   7d' },
  { prompt: '$ ', cmd: 'echo "Let\'s build something amazing"', output: "Let's build something amazing" },
]

const TypingTerminal = () => {
  const [lines, setLines] = useState([])
  const [currentCmd, setCurrentCmd] = useState(0)
  const [charIdx, setCharIdx] = useState(0)
  const [phase, setPhase] = useState('typing') // 'typing' | 'output' | 'pause'
  const termRef = useRef(null)
  const rootRef = useRef(null)
  const [seen, setSeen] = useState(false)

  // Types only while it is on screen.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => setSeen(entries.at(-1).isIntersecting))
    io.observe(rootRef.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    // Once through is enough: afterwards the session stays there to be read.
    if (!seen || currentCmd >= COMMANDS.length) return undefined

    const cmd = COMMANDS[currentCmd]

    if (phase === 'typing') {
      if (charIdx < cmd.cmd.length) {
        const t = setTimeout(() => setCharIdx(c => c + 1), 30 + Math.random() * 40)
        return () => clearTimeout(t)
      } else {
        // Done typing, show output
        const t = setTimeout(() => setPhase('output'), 200)
        return () => clearTimeout(t)
      }
    }

    if (phase === 'output') {
      setLines(prev => [
        ...prev,
        { type: 'cmd', text: cmd.prompt + cmd.cmd },
        { type: 'output', text: cmd.output },
      ])
      setPhase('pause')
    }

    if (phase === 'pause') {
      const t = setTimeout(() => {
        setCurrentCmd(c => c + 1)
        setCharIdx(0)
        setPhase('typing')
      }, 1200)
      return () => clearTimeout(t)
    }
  }, [seen, currentCmd, charIdx, phase])

  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight
  }, [lines, charIdx])

  const currentCmdObj = COMMANDS[currentCmd]

  return (
    // data-theme="dark": terminals stay dark in both site themes. shadow-elevated
    // keeps the dark island from looking flat when the page is in light mode.
    <div ref={rootRef} data-theme="dark" className="overflow-hidden rounded-3xl border border-line bg-surface-1 font-mono text-sm shadow-elevated">
      {/* Title bar — traffic lights drawn from theme tokens, not mac hexes */}
      <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-5 py-2.5">
        <div className="flex gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full opacity-80" style={{ background: 'var(--rose)' }} />
          <div className="h-2.5 w-2.5 rounded-full opacity-80" style={{ background: 'var(--accent)' }} />
          <div className="h-2.5 w-2.5 rounded-full opacity-80" style={{ background: 'var(--cat-game)' }} />
        </div>
        <span className="ml-2 text-sm text-ink-2">siddharth on zsh</span>
      </div>

      {/* Terminal content */}
      <div ref={termRef} data-lenis-prevent className="h-72 space-y-1.5 overflow-y-auto p-5">
        {lines.map((line, i) => (
          <div key={i}>
            {line.type === 'cmd' ? (
              <span className="text-accent">{line.text}</span>
            ) : (
              <pre className="mo-rise whitespace-pre-wrap break-words font-mono text-ink-2">{line.text}</pre>
            )}
          </div>
        ))}

        {!currentCmdObj && <div><span className="text-accent">$ </span><span className="ml-px inline-block h-4 w-2 bg-accent align-middle" /></div>}

        {/* Currently typing line */}
        {currentCmdObj && phase === 'typing' && (
          <div>
            <span className="text-accent">{currentCmdObj.prompt}</span>
            <span className="text-ink-1">{currentCmdObj.cmd.slice(0, charIdx)}</span>
            <span className="ml-px inline-block h-4 w-2 animate-pulse bg-accent align-middle" />
          </div>
        )}
      </div>
    </div>
  )
}

export default TypingTerminal
