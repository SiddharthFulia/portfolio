import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import EngineBook from '../components/effects/book-flip'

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

      <div className='relative max-w-6xl mx-auto px-3 sm:px-6 pt-24 sm:pt-28 [@media(max-height:519px)]:pt-20 pb-16 sm:pb-24'>
        {/* Breadcrumb */}
        <div className='flex items-center gap-2 text-sm text-ink-3 mb-3'>
          <Link to='/projects' className='hover:text-ink-2 transition-colors'>Projects</Link>
          <span>/</span>
          <span className='text-ink-2'>Chess Engine</span>
        </div>

        {/* Hero */}
        <div className='mb-6 grid gap-4 md:grid-cols-[1fr_auto] md:items-end lg:gap-10'>
          <div>
            <SplitHeading
              as='h1'
              className='text-h1'
              text='A chess engine, *visualized.*'
            />
            <p className='text-ink-2 text-sm mt-2'>Play against it in your browser and read how it picks its moves</p>
          </div>

          <div>
            <div className='flex flex-wrap gap-x-5 gap-y-1.5 md:grid md:grid-cols-2 lg:flex'>
              {[
                ['Language', 'C / JS', 'text-[color-mix(in_srgb,theme(colors.accent.cyan)_50%,rgb(var(--ink-1-c)))]'],
                ['Search', 'Alpha-Beta Pruning', 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'],
                ['Board', '10×12 Array', 'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]'],
                ['Depth', 'Iterative Deepening', 'text-accent'],
              ].map(([label, value, color]) => (
                <div key={label}>
                  <div className={`text-sm font-bold ${color}`}>{value}</div>
                  <div className='text-xs text-ink-3'>{label}</div>
                </div>
              ))}
            </div>

            <div className='flex flex-wrap gap-2 items-center mt-3'>
              <a href='https://github.com/SiddharthFulia/portfolio/blob/master/src/components/lab/ChessEngine.jsx'
                target='_blank' rel='noreferrer'
                className='inline-flex min-h-11 items-center px-3 lg:px-4 bg-surface-2 hover:bg-surface-2 text-ink-2 text-[13px] lg:text-sm rounded-lg font-semibold transition-colors'>
                Chess source on GitHub ↗
              </a>
              <Link to='/projects'
                className='inline-flex min-h-11 items-center px-3 lg:px-4 bg-surface-2/50 hover:bg-surface-2 text-ink-2 text-[13px] lg:text-sm rounded-lg font-semibold transition-colors'>
                ← Back to Projects
              </Link>
            </div>
          </div>
        </div>

        <EngineBook />

        {/* Chess Engine */}
        <div id='engine' className='glass-surface rounded-2xl overflow-hidden scroll-mt-[calc(var(--nav-bottom)+0.75rem)]'>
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
