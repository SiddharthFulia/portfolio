// StudioHeader — the shared pass-2 page header for every AI studio lane.
// Pattern (applies to every tool page under /ai/*):
//   SplitHeading with ONE *accent* phrase · one-line intro.
//
//   <StudioHeader
//     title="Direct *motion* from a sentence"
//     intro="Text-to-video and image-to-video…"
//   />
//
// Purely presentational — no fetching, no state.
import SplitHeading from "../motion/SplitHeading";

export default function StudioHeader({ title, intro, className = "" }) {
  return (
    <header className={`relative ${className}`}>
      <SplitHeading
        text={title}
        as="h1"
        className="text-h2 sm:text-h1 font-extrabold tracking-tight text-ink-1"
      />
      {intro && <p className="mt-3 max-w-2xl text-body text-ink-2">{intro}</p>}
    </header>
  );
}
