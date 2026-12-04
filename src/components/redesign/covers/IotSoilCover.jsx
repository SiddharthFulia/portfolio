// IoT Soil Testing & Crop Recommender — Arduino + ML, IEEE published.
// Motif: soil strata with a sensor probe and a sprouting recommendation.
import CoverBase from "./CoverBase";

export default function IotSoilCover({ className = "" }) {
  return (
    <CoverBase className={className} label="IoT soil testing — sensor probe in soil layers beside a sprout">
      {/* soil strata */}
      <g>
        <rect x="0" y="300" width="800" height="70" fill="var(--cat-game)" opacity="0.14" />
        <rect x="0" y="370" width="800" height="70" fill="var(--cat-game)" opacity="0.22" />
        <rect x="0" y="440" width="800" height="60" fill="var(--cat-game)" opacity="0.3" />
        <line x1="0" y1="300" x2="800" y2="300" stroke="var(--cat-game)" strokeWidth="1.5" opacity="0.6" />
      </g>
      {/* probe */}
      <g>
        <rect x="245" y="170" width="30" height="100" rx="6" fill="var(--surface-2)" stroke="var(--cat-eng)" strokeWidth="2" />
        <rect x="256" y="270" width="8" height="150" fill="var(--cat-eng)" />
        <path d="M 252 420 L 268 420 L 260 445 Z" fill="var(--cat-eng)" />
        {/* reading waves */}
        <g stroke="var(--cat-eng)" strokeWidth="2" fill="none" opacity="0.7">
          <path d="M 290 200 q 12 -12 24 0" />
          <path d="M 296 182 q 18 -18 36 0" />
        </g>
      </g>
      {/* sprout */}
      <g strokeLinecap="round">
        <path d="M 520 300 C 520 250 520 230 520 210" stroke="var(--cat-game)" strokeWidth="4" fill="none" />
        <path d="M 520 240 C 490 230 475 205 478 180 C 505 185 520 210 520 240 Z" fill="var(--cat-game)" />
        <path d="M 520 215 C 550 205 565 180 562 155 C 535 160 520 185 520 215 Z" fill="var(--accent)" />
      </g>
      <text x="60" y="90" fontFamily="var(--font-mono)" fontSize="15" letterSpacing="3" fill="var(--text-3)">
        ARDUINO + ML · IEEE XPLORE
      </text>
    </CoverBase>
  );
}
