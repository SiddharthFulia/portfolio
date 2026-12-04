// CrickSpeakAI — cricket analytics with live AI commentary.
// Motif: ball trajectory arc over a commentary waveform.
import CoverBase from "./CoverBase";

const BARS = [12, 28, 18, 44, 30, 58, 36, 70, 42, 60, 34, 50, 26, 38, 20, 30, 14, 22, 10, 16];

export default function CrickSpeakCover({ className = "" }) {
  return (
    <CoverBase className={className} label="CrickSpeakAI — ball trajectory over a commentary waveform">
      {/* pitch line */}
      <line x1="80" y1="330" x2="720" y2="330" stroke="var(--text-3)" strokeWidth="1.5" opacity="0.6" />
      {/* bounce trajectory */}
      <path
        d="M 90 320 Q 230 120 370 320 Q 480 180 580 320 Q 650 240 720 300"
        fill="none"
        stroke="var(--cat-game)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {[90, 370, 580].map((x) => (
        <circle key={x} cx={x} cy="320" r="5" fill="var(--cat-game)" />
      ))}
      <circle cx="720" cy="300" r="9" fill="var(--accent)" />
      {/* commentary waveform */}
      <g fill="var(--accent)" opacity="0.85">
        {BARS.map((h, i) => (
          <rect key={i} x={120 + i * 28} y={420 - h / 2} width="8" height={h} rx="4" />
        ))}
      </g>
      <text x="60" y="90" fontFamily="var(--font-mono)" fontSize="15" letterSpacing="3" fill="var(--text-3)">
        SHOTSENSE CNN · CATCHVISION LSTM
      </text>
    </CoverBase>
  );
}
