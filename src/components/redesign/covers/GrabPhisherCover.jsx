// GrabPhisher — Ethereum phishing detection (EvolveGCN + Node2vec).
// Motif: a transaction graph with one flagged (phishing) node.
import CoverBase from "./CoverBase";

const NODES = [
  { x: 150, y: 140, r: 10 },
  { x: 300, y: 90, r: 8 },
  { x: 420, y: 180, r: 12 },
  { x: 250, y: 280, r: 9 },
  { x: 520, y: 90, r: 7 },
  { x: 610, y: 220, r: 10 },
  { x: 480, y: 330, r: 8 },
  { x: 330, y: 400, r: 9 },
  { x: 650, y: 380, r: 7 },
];
const FLAGGED = { x: 580, y: 300, r: 16 };
const EDGES = [
  [0, 1], [1, 2], [0, 3], [3, 2], [2, 4], [2, 5], [5, 8], [3, 7], [7, 6], [6, 5], [2, 6],
];

export default function GrabPhisherCover({ className = "" }) {
  return (
    <CoverBase className={className} label="GrabPhisher — graph neural network flagging a phishing node">
      <g stroke="var(--text-3)" strokeWidth="1.5" opacity="0.55">
        {EDGES.map(([a, b], i) => (
          <line key={i} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} />
        ))}
        <line x1={NODES[5].x} y1={NODES[5].y} x2={FLAGGED.x} y2={FLAGGED.y} stroke="var(--rose)" strokeWidth="2.5" opacity="1" />
        <line x1={NODES[6].x} y1={NODES[6].y} x2={FLAGGED.x} y2={FLAGGED.y} stroke="var(--rose)" strokeWidth="2.5" opacity="1" />
      </g>
      <g>
        {NODES.map((n, i) => (
          <circle key={i} cx={n.x} cy={n.y} r={n.r} fill="var(--surface-2)" stroke="var(--cat-eng)" strokeWidth="2" />
        ))}
      </g>
      {/* flagged node — ringed in rose */}
      <circle cx={FLAGGED.x} cy={FLAGGED.y} r={FLAGGED.r + 10} fill="none" stroke="var(--rose)" strokeWidth="1.5" strokeDasharray="4 5" />
      <circle cx={FLAGGED.x} cy={FLAGGED.y} r={FLAGGED.r} fill="var(--rose)" opacity="0.9" />
      <text x="580" y="305" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="13" fill="var(--accent-ink)">!</text>
      <text x="60" y="450" fontFamily="var(--font-mono)" fontSize="15" letterSpacing="3" fill="var(--text-3)">
        EVOLVEGCN · 93% ACC · 92% F1
      </text>
    </CoverBase>
  );
}
