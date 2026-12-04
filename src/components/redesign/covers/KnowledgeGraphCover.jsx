// LTTS Knowledge Graph — entity extraction from unstructured documents.
// Motif: a document fanning out into a hub-and-spoke entity graph.
import CoverBase from "./CoverBase";

const SPOKES = [
  { x: 470, y: 110 },
  { x: 590, y: 160 },
  { x: 650, y: 260 },
  { x: 610, y: 370 },
  { x: 480, y: 410 },
];

export default function KnowledgeGraphCover({ className = "" }) {
  return (
    <CoverBase className={className} label="Knowledge graph — a document fanning into linked entities">
      {/* document */}
      <g>
        <rect x="120" y="140" width="150" height="200" rx="10" fill="var(--surface-2)" stroke="var(--text-3)" strokeWidth="1.5" />
        {[175, 200, 225, 250, 275, 300].map((y, i) => (
          <line key={y} x1="145" y1={y} x2={i % 3 === 2 ? 210 : 245} y2={y} stroke="var(--text-3)" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
        ))}
      </g>
      {/* extraction beam */}
      <path d="M 270 240 C 330 240 340 255 400 255" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" />
      {/* hub */}
      <circle cx="430" cy="255" r="20" fill="var(--accent)" />
      {/* spokes */}
      <g stroke="var(--cat-tool)" strokeWidth="1.8" opacity="0.8">
        {SPOKES.map((s, i) => (
          <line key={i} x1="430" y1="255" x2={s.x} y2={s.y} />
        ))}
        <line x1={SPOKES[0].x} y1={SPOKES[0].y} x2={SPOKES[1].x} y2={SPOKES[1].y} />
        <line x1={SPOKES[2].x} y1={SPOKES[2].y} x2={SPOKES[3].x} y2={SPOKES[3].y} />
      </g>
      <g>
        {SPOKES.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r="11" fill="var(--surface-2)" stroke="var(--cat-tool)" strokeWidth="2" />
        ))}
      </g>
      <text x="60" y="450" fontFamily="var(--font-mono)" fontSize="15" letterSpacing="3" fill="var(--text-3)">
        TOP 3 / 30,000+ · LTTS TECHGIUM
      </text>
    </CoverBase>
  );
}
