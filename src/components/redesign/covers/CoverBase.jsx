// Shared chrome for the research-project cover art. Every cover is pure
// SVG driven by theme tokens (var(--…)) so it re-colours itself in light
// and dark mode with zero JS. Cards render the title themselves — covers
// are art only.
export default function CoverBase({ children, className = "", label }) {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid slice"
      className={`block h-full w-full ${className}`}
    >
      <rect width="800" height="500" fill="var(--surface-1)" />
      {/* faint dot grid so the art never floats on a flat void */}
      <g fill="var(--text-3)" opacity="0.18">
        {Array.from({ length: 10 }, (_, r) =>
          Array.from({ length: 16 }, (_, c) => (
            <circle key={`${r}-${c}`} cx={25 + c * 50} cy={25 + r * 50} r="1.2" />
          ))
        )}
      </g>
      {children}
    </svg>
  );
}
