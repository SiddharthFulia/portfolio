// The drawings in the engine book. Kept to a few paths each: a turning page
// holds several copies of them. Colours come from the book (book.css).

// Pieces in a 45 by 45 box, standing on y = 39.
const PIECES = {
  pawn: 'M22.5 9.5a5.4 5.4 0 0 1 3.3 9.7c2.8 1.5 4.6 4.2 4.6 7.3 0 1.7-.5 3.2-1.4 4.5 3.7 1.7 6 4.8 6 8H10c0-3.2 2.3-6.3 6-8a8 8 0 0 1-1.4-4.5c0-3.1 1.8-5.8 4.6-7.3a5.4 5.4 0 0 1 3.3-9.7z',
  rook: 'M11 9h5v3.5h4V9h5v3.5h4V9h5v7.6l-3.6 3.2 1.2 11.9L35 35.4V39H10v-3.6l3.4-3.7 1.2-11.9L11 16.6z',
  bishop: 'M22.5 6a2.7 2.7 0 0 1 1.9 4.6c4.2 2.5 7.1 7 7.1 11.3 0 2.9-1.3 5.3-3.4 6.9l1 3.9c4.2.3 6.9 1.5 6.9 3.2V39H9v-3.1c0-1.7 2.7-2.9 6.9-3.2l1-3.9c-2.1-1.6-3.4-4-3.4-6.9 0-4.3 2.9-8.8 7.1-11.3A2.7 2.7 0 0 1 22.5 6zM21.3 14.5v3h-3v2.4h3v4.6h2.4v-4.6h3v-2.4h-3v-3z',
  knight: 'M15.2 39c-.4-6.6 2.9-10.7 7.3-14.6-2.7 1.5-5.5 1.9-7.9 3.3-1.9 1.1-2.7 3.6-4.9 3.4-2.3-.2-3.6-2.7-2.7-5 1.5-3.7 4.7-6.6 6.3-10.6.5-2.5 1.8-4.3 3.6-5.6l-.7-4.5 4.7 3C30.6 9.2 36.4 16 36.4 27.2c0 4.3.4 8.2 1.1 11.8zM17.6 14.3a1.5 1.5 0 1 0 .1 3 1.5 1.5 0 0 0-.1-3z',
  queen: 'M8.2 12.2l6.3 9.5.6-12.7 5 11.3 2.4-13.3 2.4 13.3 5-11.3.6 12.7 6.3-9.5-3.4 16.3.8 3.7c1.4.6 2.3 1.5 2.3 2.6V39h-28v-4.2c0-1.1.9-2 2.3-2.6l.8-3.7z',
  king: 'M21 4.5h3v3h3v2.9h-3v2.9c3.3.2 5 1.5 5.7 3.2 4.7-1.5 8.8 1.2 8.8 5.7 0 4.1-3.1 6.7-5.7 9l.4 2.9c1.6.6 2.5 1.4 2.5 2.5V39H9.3v-2.4c0-1.1.9-1.9 2.5-2.5l.4-2.9c-2.6-2.3-5.7-4.9-5.7-9 0-4.5 4.1-7.2 8.8-5.7.7-1.7 2.4-3 5.7-3.2v-2.9h-3V7.5h3z',
}
const Piece = ({ kind, x, y, size, light }) => (
  <path
    d={PIECES[kind]} transform={`translate(${x} ${y}) scale(${size / 45})`} fillRule='evenodd'
    className={light ? 'bk-white' : 'bk-black'}
  />
)

const Figure = ({ label, box = '0 0 400 220', children }) => <svg viewBox={box} role='img' aria-label={label} className='bk-figure'>{children}</svg>

// The dark squares of a board of `n` by `m`, as one path.
const squares = (n, m, s, x0, y0, odd = 1) => {
  let d = ''
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) if ((r + c) % 2 === odd) d += `M${x0 + c * s} ${y0 + r * s}h${s}v${s}h${-s}z`
  return d
}

export const KnightFigure = () => (
  <Figure label='A knight on a chessboard' box='0 0 400 200'>
    <path d={squares(10, 2, 40, 0, 120)} className='bk-soft' transform='matrix(1 0 -0.55 0.62 128 76)' />
    <ellipse cx='204' cy='176' rx='72' ry='10' className='bk-shadow' />
    <path d={PIECES.knight} transform='translate(108 -4) scale(4.5)' fillRule='evenodd' className='bk-grad' />
  </Figure>
)

export const BoardFigure = () => {
  const s = 16.5, x = 118, y = 11
  const at = (c, r) => [x + (c + 0.5) * s, y + (r + 0.5) * s]
  const [kx, ky] = at(2, 8), jumps = [[1, -2], [-1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, -1], [-2, 1]]
  return (
    <Figure label='The board of 64 squares inside a border: 10 squares wide and 12 high. Some jumps of a knight end in the border.' box='52 4 328 212'>
      <rect x={x} y={y} width={s * 10} height={s * 12} className='bk-soft' />
      <rect x={x + s} y={y + s * 2} width={s * 8} height={s * 8} className='bk-paper' />
      <path d={squares(8, 8, s, x + s, y + s * 2)} className='bk-mid' />
      <path d={Array.from({ length: 11 }, (_, i) => `M${x + i * s} ${y}v${s * 12}`).join('') + Array.from({ length: 13 }, (_, i) => `M${x} ${y + i * s}h${s * 10}`).join('')} className='bk-line' strokeWidth='0.5' />
      {jumps.map(([dx, dy]) => {
        const [tx, ty] = at(2 + dx, 8 + dy), off = 2 + dx < 1 || 8 + dy > 9
        return (
          <g key={`${dx}${dy}`} className={off ? 'bk-no' : 'bk-yes'}>
            <path d={`M${kx} ${ky}L${tx} ${ty}`} strokeWidth='1.2' opacity='0.55' fill='none' />
            {off ? <path d={`M${tx - 3.5} ${ty - 3.5}l7 7m0-7l-7 7`} strokeWidth='2.2' fill='none' /> : <circle cx={tx} cy={ty} r='3.6' stroke='none' className='bk-yes-fill' />}
          </g>
        )
      })}
      <Piece kind='knight' x={kx - 10.5} y={ky - 11.5} size={21} />
      <text x={x - 14} y={y + s * 6 + 4} textAnchor='end' className='bk-note'>12 rows</text>
      <text x={x + s * 10 + 14} y={y + s * 1.2} className='bk-note'>off the board</text>
      <path d={`M${x + s * 10 + 11} ${y + s}h-14`} className='bk-line' strokeWidth='1' />
      <text x={x + s * 10 + 14} y={y + s * 6 + 4} className='bk-note'>10 columns</text>
    </Figure>
  )
}

export const AlphaBetaFigure = () => {
  const kids = [80, 200, 320], leaves = [[56, '6'], [80, '7'], [104, '9'], [176, '3'], [200, ''], [224, ''], [296, '8'], [320, '9'], [344, '12']]
  return (
    <Figure label='A tree of moves. The first branch is worth 6. In the second a reply worth 3 turns up, so its other two replies are cut. The third is worth 8 and is played.' box='36 8 328 208'>
      <path d='M200 34L80 98M200 34L200 98' className='bk-line' strokeWidth='1.8' />
      <path d='M200 34L320 98M320 98L296 166' className='bk-yes' strokeWidth='3.2' fill='none' />
      <path d='M80 98L56 166M80 98L80 166M80 98L104 166M200 98L176 166M320 98L320 166M320 98L344 166' className='bk-line' strokeWidth='1.8' />
      <path d='M200 98L200 166M200 98L224 166' className='bk-line' strokeWidth='1.6' strokeDasharray='3 5' opacity='0.7' />
      <path d='M190 138l44-14' className='bk-no' strokeWidth='3' />
      <rect x='182' y='16' width='36' height='36' rx='9' className='bk-black' /><Piece kind='queen' x={187} y={20} size={26} light />
      {kids.map((x, i) => <g key={x}><circle cx={x} cy='98' r='17' className={i === 2 ? 'bk-yes-fill' : 'bk-mid'} /><text x={x} y='103' textAnchor='middle' className={`bk-num ${i === 2 ? 'bk-on' : ''}`}>{['6', '3', '8'][i]}</text></g>)}
      {leaves.map(([x, v]) => <g key={x} opacity={v ? 1 : 0.45}><rect x={x - 11} y='160' width='22' height='22' rx='6' className='bk-soft' /><text x={x} y='175.5' textAnchor='middle' className='bk-note'>{v}</text></g>)}
      <text x='200' y='207' textAnchor='middle' className='bk-note'>two replies never looked at</text>
    </Figure>
  )
}

export const OrderFigure = () => (
  <Figure label='What a captured piece counts: queen 900, rook 500, bishop 330, knight 320, pawn 100. The dearest is searched first.' box='16 4 368 262'>
    {[['queen', 900], ['rook', 500], ['bishop', 330], ['knight', 320], ['pawn', 100]].map(([kind, v], i) => (
      <g key={kind} transform={`translate(0 ${10 + i * 52})`}>
        <text x='34' y='24' textAnchor='end' className='bk-num'>{i + 1}</text>
        <Piece kind={kind} x={50} y={1} size={34} />
        <rect x='98' y='9' width={(v / 900) * 236} height='18' rx='5' className={i ? 'bk-mid' : 'bk-grad'} />
        <text x={108 + (v / 900) * 236} y='23.5' className='bk-note'>{v}</text>
      </g>
    ))}
  </Figure>
)

export const DeepeningFigure = () => (
  <Figure label='Three searches from the same move: one move deep, then two, then three. The best line of each is tried first in the next.' box='36 8 356 208'>
    {[[70, 62, '1'], [185, 112, '2'], [318, 166, '3']].map(([x, h, n], i) => {
      const w = h * 0.42
      return (
        <g key={n}>
          <path d={`M${x} 24L${x - w} ${24 + h}H${x + w}z`} className={i === 2 ? 'bk-mid' : 'bk-soft'} />
          {i > 0 && <path d={`M${x - w * 0.36} ${24 + h * 0.36}H${x + w * 0.36}${i > 1 ? `M${x - w * 0.68} ${24 + h * 0.68}H${x + w * 0.68}` : ''}`} className='bk-line' strokeWidth='1' strokeDasharray='2 4' />}
          <path d={[`M${x} 24l${-6 - i} ${h / (i + 1)}`, i > 0 && `l${10 + i * 4} ${h / (i + 1)}`, i > 1 && `l-12 ${h / 3}`].filter(Boolean).join('')} className='bk-yes' strokeWidth='3' fill='none' strokeLinejoin='round' />
          <circle cx={x} cy='24' r='8' className='bk-black' />
          <text x={x} y={24 + h + 20} textAnchor='middle' className='bk-note'>depth {n}</text>
        </g>
      )
    })}
    <path d='M108 60h30m-7-5l7 5-7 5M236 60h30m-7-5l7 5-7 5' className='bk-line' strokeWidth='1.8' fill='none' />
  </Figure>
)

export const QuietFigure = () => {
  const s = 39, x = 102, y = 12, at = (c, r) => [x + c * s, y + r * s]
  const step = (from, to, n, no) => {
    const [ax, ay] = at(...from), [bx, by] = at(...to), h = s / 2, d = Math.hypot(bx - ax, by - ay), k = (d - 17) / d
    const ex = ax + (bx - ax) * k + h, ey = ay + (by - ay) * k + h, mx = (ax + bx) / 2 + h, my = (ay + by) / 2 + h
    return (
      <g key={n}>
        <path d={`M${ax + h} ${ay + h}L${ex} ${ey}`} className={no ? 'bk-no' : 'bk-yes'} strokeWidth='4' strokeLinecap='round' opacity='0.85' />
        <circle cx={mx} cy={my} r='9.5' className={no ? 'bk-no-fill' : 'bk-yes-fill'} /><text x={mx} y={my + 4.5} textAnchor='middle' className='bk-note bk-on'>{n}</text>
      </g>
    )
  }
  return (
    <Figure label='A rook takes a bishop, and a pawn takes the rook back. A search that stops after the first capture misses the second.' box='96 6 264 206'>
      <rect x={x} y={y} width={s * 5} height={s * 5} rx='3' className='bk-soft' />
      <path d={squares(5, 5, s, x, y)} className='bk-mid' />
      {step([0, 3], [3, 3], 1)}{step([4, 2], [3, 3], 2, true)}
      <Piece kind='rook' x={x + 2.5} y={y + 3 * s + 1} size={34} light /><Piece kind='bishop' x={x + 3 * s + 2.5} y={y + 3 * s + 1} size={34} />
      <Piece kind='pawn' x={x + 4 * s + 2.5} y={y + 2 * s + 1} size={34} /><Piece kind='king' x={x + 3 * s + 2.5} y={y + 1} size={34} /><Piece kind='king' x={x + s + 2.5} y={y + 4 * s + 1} size={34} light />
      <text x={x + 5 * s + 14} y={y + 3 * s + 14} className='bk-note'>+330</text>
      <text x={x + 5 * s + 14} y={y + 3 * s + 32} className='bk-note'>−500</text>
    </Figure>
  )
}

export const DeltaFigure = () => (
  <Figure label='The score now, plus the captured piece, plus 200 points. A rook reaches above alpha and is searched. A pawn stays below it and is skipped.' box='46 12 334 204'>
    <path d='M54 24V188H372' className='bk-line' strokeWidth='1.5' fill='none' />
    {[[96, 'rook', 90, 'searched'], [236, 'pawn', 18, 'skipped']].map(([x, kind, h, say], i) => (
      <g key={kind}>
        <rect x={x} y={188 - 54} width='62' height='54' className='bk-soft' />
        <rect x={x} y={188 - 54 - h} width='62' height={h} className={i ? 'bk-no-fill' : 'bk-yes-fill'} opacity='0.85' />
        <rect x={x + 0.75} y={188 - 54 - h - 27} width='60.5' height='26' className='bk-line' fill='none' strokeDasharray='3 4' strokeWidth='1.5' />
        <Piece kind={kind} x={x + 74} y={188 - 78} size={36} />
        <text x={x + 31} y='207' textAnchor='middle' className='bk-note'>{say}</text>
      </g>
    ))}
    <path d='M54 66H372' className='bk-ink-line' strokeWidth='2.4' strokeDasharray='8 5' />
    <text x='372' y='58' textAnchor='end' className='bk-num'>alpha</text>
  </Figure>
)

// The engine's own table for the knight (PST in lab/ChessEngine.jsx), left half; the right half mirrors it.
const KNIGHT_WORTH = [[-50, -40, -30, -30], [-40, -20, 0, 0], [-30, 0, 10, 15], [-30, 5, 15, 20], [-30, 0, 15, 20], [-30, 5, 10, 15], [-40, -20, 0, 5], [-50, -40, -30, -30]]
export const TableFigure = () => {
  const s = 24, x = 104, y = 14, levels = {}
  KNIGHT_WORTH.forEach((row, r) => [...row, ...[...row].reverse()].forEach((v, c) => { levels[v] = (levels[v] || '') + `M${x + c * s} ${y + r * s}h${s}v${s}h${-s}z` }))
  return (
    <Figure label='A chessboard shaded by what a knight is worth on each square: least in the corners, most in the centre.' box='58 8 284 204'>
      {Object.entries(levels).map(([v, d]) => <path key={v} d={d} className='bk-heat' opacity={0.08 + ((+v + 50) / 70) * 0.92} />)}
      <rect x={x} y={y} width={s * 8} height={s * 8} className='bk-line' fill='none' strokeWidth='1.2' />
      <Piece kind='knight' x={x + 3 * s + 0.5} y={y + 4 * s} size={23} light />
      <text x={x - 12} y={y + 17} textAnchor='end' className='bk-num'>−50</text>
      <text x={x + 8 * s + 12} y={y + 4 * s + 17} className='bk-num'>+20</text>
    </Figure>
  )
}

export const PathFigure = () => (
  <Figure label='A pawn walks up a file and becomes a queen' box='16 12 368 150'>
    <path d={squares(8, 3, 44, 24, 21)} className='bk-mid' /><path d={squares(8, 3, 44, 24, 21, 0)} className='bk-soft' />
    <path d='M66 128C140 128 150 66 214 66S300 52 330 50' className='bk-yes' strokeWidth='3' strokeDasharray='1 8' strokeLinecap='round' fill='none' />
    <Piece kind='pawn' x={28} y={111} size={36} />
    <path d={PIECES.queen} transform='translate(328 17) scale(0.98)' className='bk-grad' />
  </Figure>
)

export const CrownFigure = () => (
  <Figure label='A white king and a black king facing each other'>
    <path d={squares(8, 2, 42, 32, 150)} className='bk-soft' transform='matrix(1 0 -0.4 0.7 76 60)' />
    <ellipse cx='134' cy='181' rx='46' ry='7' className='bk-shadow' /><ellipse cx='270' cy='181' rx='46' ry='7' className='bk-shadow' />
    <path d={PIECES.king} transform='translate(52 40) scale(3.6)' className='bk-white' strokeWidth='0.7' />
    <path d={PIECES.king} transform='translate(188 40) scale(3.6)' className='bk-black' />
  </Figure>
)

export const CoverFigure = () => (
  <svg viewBox='0 0 45 45' className='bk-cover-knight' aria-hidden><path d={PIECES.knight} fillRule='evenodd' className='bk-grad' /></svg>
)
