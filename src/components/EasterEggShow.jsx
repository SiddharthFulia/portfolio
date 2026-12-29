// What the Konami code starts: icons float up past a short message. Loaded only then.
import { Bot, Brain, Flame, Gamepad2, Laptop, PartyPopper, Rocket, Sparkles, Star, Zap } from 'lucide-react'

const ICONS = [Rocket, Star, PartyPopper, Flame, Zap, Sparkles, Gamepad2, Laptop, Bot, Brain]
const TONES = ['var(--accent)', 'var(--rose)', 'var(--fuchsia)']

const PARTICLES = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  Icon: ICONS[i % ICONS.length],
  tone: TONES[i % TONES.length],
  x: Math.random() * 100,
  delay: Math.random() * 2,
  size: 16 + Math.random() * 24,
  duration: 2 + Math.random() * 3,
}))

export default function EasterEggShow() {
  return (
    <div className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden">
      {PARTICLES.map(({ id, Icon, tone, x, delay, size, duration }) => (
        <div
          key={id}
          aria-hidden
          className="absolute motion-reduce:hidden"
          style={{ left: `${x}%`, bottom: '-10%', color: tone, animation: `easterRise ${duration}s ease-out ${delay}s forwards` }}
        >
          <Icon size={size} />
        </div>
      ))}

      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div role="status" className="glass-surface rounded-card px-8 py-6 text-center motion-reduce:!animate-none" style={{ animation: 'easterPop 0.5s ease-out 0.3s both' }}>
          <Gamepad2 size={56} strokeWidth={1.5} className="mx-auto mb-3 text-accent" aria-hidden />
          <div className="text-2xl font-extrabold tracking-tight text-ink-1">You found the secret</div>
          <div className="mt-1 text-sm text-ink-2">That was the Konami code.</div>
        </div>
      </div>

      <style>{`
        @keyframes easterRise {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(-120vh) rotate(720deg); opacity: 0; }
        }
        @keyframes easterPop {
          0% { transform: scale(0); opacity: 0; }
          50% { transform: scale(1.2); }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  )
}
