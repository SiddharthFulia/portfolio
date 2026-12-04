import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'

const ChessEngine = lazy(() => import('../components/lab/ChessEngine'))

const Loader = () => (
  <div className='flex items-center justify-center py-32'>
    <div className='flex flex-col items-center gap-3'>
      <div className='w-10 h-10 border-2 border-accent-cyan border-t-transparent rounded-full animate-spin' />
      <span className='text-ink-2 text-sm'>Loading Chess Engine...</span>
    </div>
  </div>
)

export default function ChessViz() {
  return (
    <div className='relative min-h-screen bg-bg text-ink-1'>
      <AmbientBackdrop hues={['var(--cat-eng)', 'var(--accent)']} className='fixed' />
      {/* Subtle dot grid — engine-cyan token so it flips with the theme */}
      <div className='fixed inset-0 pointer-events-none opacity-[0.03]'
        style={{ backgroundImage: 'radial-gradient(circle, var(--cat-eng) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

      <div className='relative max-w-6xl mx-auto px-3 sm:px-6 pt-24 sm:pt-32 pb-16 sm:pb-24'>
        {/* Breadcrumb */}
        <div className='flex items-center gap-2 text-sm text-ink-3 mb-6'>
          <Link to='/projects' className='hover:text-ink-2 transition-colors'>Projects</Link>
          <span>/</span>
          <span className='text-ink-2'>Chess Engine</span>
        </div>

        {/* Hero */}
        <div className='mb-8 sm:mb-10'>
          <p className='eyebrow mb-2'>~/chess/engine</p>
          <SplitHeading
            as='h1'
            className='text-h1 font-semibold tracking-tight'
            text='A chess engine, *visualized.*'
            animateOnMount
          />
          <p className='text-ink-3 text-xs sm:text-sm mt-2'>Live visualization of the engine running in your browser</p>

          <div className='flex flex-wrap gap-4 sm:gap-6 mt-4'>
            {[
              ['Language', 'C / JS', 'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'],
              ['Search', 'Alpha-Beta Pruning', 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'],
              ['Board', '10×12 Array', 'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]'],
              ['Depth', 'Iterative Deepening', 'text-accent'],
            ].map(([label, value, color]) => (
              <div key={label}>
                <div className={`text-sm font-bold ${color}`}>{value}</div>
                <div className='text-[11px] text-ink-3'>{label}</div>
              </div>
            ))}
          </div>

          <div className='flex flex-wrap gap-3 items-center mt-5'>
            <a href='https://github.com/SiddharthFulia/Chess-engine'
              target='_blank' rel='noreferrer'
              className='px-4 py-2 bg-surface-2 hover:bg-surface-2 text-ink-2 text-sm rounded-lg font-semibold transition-colors'>
              View Source on GitHub ↗
            </a>
            <Link to='/projects'
              className='px-4 py-2 bg-surface-2/50 hover:bg-surface-2 text-ink-2 text-sm rounded-lg font-semibold transition-colors'>
              ← Back to Projects
            </Link>
            {/* Private repo tooltip */}
            <div className='relative group'>
              <div className='w-7 h-7 rounded-full bg-surface-2 border border-line-strong flex items-center justify-center
                              text-ink-3 text-sm cursor-default hover:bg-surface-2 hover:text-ink-2 transition-colors font-serif italic'>
                i
              </div>
              <div className='absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 glass-surface text-ink-1 text-xs
                              rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity
                              duration-200 whitespace-nowrap z-10 font-sans'>
                Private repo — proprietary algorithms & logic.
                <br />Request access via GitHub.
              </div>
            </div>
          </div>

          <div className='mt-6 h-px bg-surface-2' />
        </div>

        {/* How it works panel */}
        <div className='mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
          {[
            {
              title: 'Alpha-Beta Pruning',
              desc: 'Minimax search with alpha-beta cutoffs eliminates branches that cannot influence the final decision, searching deeper in less time.',
            },
            {
              title: 'Piece-Square Tables',
              desc: 'Material counting + 6 positional tables (one per piece type) score each position. Knights love the center, rooks love open files, kings stay safe.',
            },
            {
              title: 'Iterative Deepening',
              desc: 'Searches depth 1, then 2, then 3... each deeper iteration reuses the best move from the last for superior move ordering.',
            },
            {
              title: 'Quiescence Search',
              desc: 'At leaf nodes, continues searching all captures and promotions to resolve tactical sequences. Prevents the horizon effect — no more trading a rook for a bishop.',
            },
            {
              title: 'MVV-LVA Ordering',
              desc: 'Most Valuable Victim — Least Valuable Attacker. Captures are searched best-first (QxP before PxP) for maximum pruning efficiency.',
            },
            {
              title: 'Delta Pruning',
              desc: 'In quiescence, skips captures that cannot raise alpha even if the piece is won for free. Reduces node count by 30-50% with zero accuracy loss.',
            },
          ].map(item => (
            <div key={item.title} className='glass-surface rounded-2xl p-4'>
              <h3 className='text-ink-1 font-bold text-sm'>{item.title}</h3>
              <p className='text-ink-2 text-xs mt-1 leading-relaxed'>{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Chess Engine */}
        <div className='glass-surface rounded-2xl overflow-hidden'>
          <div className='flex flex-wrap items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 bg-surface-2/60 border-b border-line'>
            <span className='text-ink-1 font-semibold text-xs sm:text-sm mr-1'>Live Chess Engine</span>
            <span className='px-1.5 sm:px-2 py-0.5 bg-surface-2 text-accent text-[10px] sm:text-xs rounded font-mono'>Alpha-Beta</span>
            <span className='px-1.5 sm:px-2 py-0.5 bg-surface-2 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] text-[10px] sm:text-xs rounded font-mono'>Iterative Deepening</span>
            <span className='px-1.5 sm:px-2 py-0.5 bg-surface-2 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] text-[10px] sm:text-xs rounded font-mono'>Quiescence Search</span>
            <span className='hidden sm:inline px-2 py-0.5 bg-surface-2 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] text-xs rounded font-mono'>MVV-LVA</span>
            <span className='hidden sm:inline px-2 py-0.5 bg-surface-2 text-accent text-xs rounded font-mono'>Delta Pruning</span>
          </div>
          <div className='p-4'>
            <Suspense fallback={<Loader />}>
              <ChessEngine />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
