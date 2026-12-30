// One small bar per project, in the colour of its category: the amount, shown
// instead of written. Used by the group headings; the filter draws its own.
export default function Marks({ hues, className = "" }) {
  return (
    <span aria-hidden className={`pj-marks ${className}`}>
      {hues.map(({ key, hue }, i) => (
        <i key={i} data-of={key} style={{ "--hue": hue, "--i": i }} />
      ))}
    </span>
  );
}
