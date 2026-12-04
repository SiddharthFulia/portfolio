// Quantum-Resistant Cryptography — proprietary post-quantum encryption.
// Motif: a lattice (the hard problem) sheltering a keyhole.
import CoverBase from "./CoverBase";

export default function QuantumCryptoCover({ className = "" }) {
  const pts = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 9; c++) {
      pts.push({ x: 120 + c * 70 + (r % 2) * 35, y: 90 + r * 70 });
    }
  }
  return (
    <CoverBase className={className} label="Quantum-resistant cryptography — lattice points around a keyhole">
      <g>
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="var(--cat-sim)" opacity={0.35 + ((i * 7) % 10) / 18} />
        ))}
      </g>
      {/* basis vectors */}
      <g stroke="var(--cat-sim)" strokeWidth="2.5" strokeLinecap="round">
        <line x1="400" y1="230" x2="540" y2="160" />
        <line x1="400" y1="230" x2="470" y2="300" />
      </g>
      {/* keyhole */}
      <g transform="translate(400 335)">
        <circle cx="0" cy="0" r="46" fill="none" stroke="var(--accent)" strokeWidth="3" />
        <circle cx="0" cy="-10" r="13" fill="var(--accent)" />
        <path d="M -9 0 L 9 0 L 14 34 L -14 34 Z" fill="var(--accent)" />
      </g>
      <text x="60" y="455" fontFamily="var(--font-mono)" fontSize="15" letterSpacing="3" fill="var(--text-3)">
        POST-QUANTUM · BEATS AES IN SPACE + TIME
      </text>
    </CoverBase>
  );
}
