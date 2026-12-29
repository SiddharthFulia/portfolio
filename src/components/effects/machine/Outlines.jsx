// How the shroud came to be, in three outlines. BODY is what sdf.js traces for it
// (body in cooler.js, in millimetres).
const FANS = [-97, 0, 97];
const BODY = 'M-101.2 58L-97.2 58.1L-92.4 58L-88.4 57.6L-83.6 56.8L-78.8 55.6L-74 54.2L-58 48.7L-54 47.9L-50 47.5L-44.4 47.7L-39.6 48.6L-22.8 54.3L-14 56.6L-6.8 57.8L-0.4 58.1L3.6 58L7.6 57.7L15.1 56.4L23.8 54L38.8 48.8L42 48L46 47.6L51.5 47.6L56.4 48.3L59.6 49.2L73.2 54L79.6 55.9L87.6 57.5L91.6 57.9L95.6 58.1L99.6 58.1L103.6 57.8L108 57.2L112.4 56.3L121.2 53.9L134.8 49.1L138.8 47.3L142.8 44.8L145.8 42L148.2 38.8L149.9 35.6L151 32.4L153.2 23.6L154.6 17.2L155.6 10.8L156.1 5.2L156.3 -0.4L156 -6.8L155.4 -12.4L154.2 -18.8L152.1 -28.4L150.5 -34L149.5 -36.4L148.4 -38.5L145.8 -42L144.2 -43.6L142.3 -45.2L138 -47.7L134.8 -49.1L125.2 -52.5L116.4 -55.3L108.4 -57.1L100.4 -58.1L96.4 -58.1L91.6 -57.9L87.6 -57.5L82.8 -56.6L74 -54.2L58 -48.7L54 -47.9L50 -47.5L44.4 -47.7L39.6 -48.6L22.8 -54.3L14 -56.6L6.8 -57.8L0.4 -58.1L-3.6 -58L-7.6 -57.7L-15.1 -56.4L-23.8 -54L-38.8 -48.8L-42 -48L-46 -47.6L-51.5 -47.6L-56.4 -48.3L-59.6 -49.2L-73.2 -54L-79.6 -55.9L-87.6 -57.5L-91.6 -57.9L-95.6 -58.1L-99.6 -58.1L-103.6 -57.8L-108 -57.2L-112.4 -56.3L-121.2 -53.9L-134.8 -49.1L-138.8 -47.3L-142.8 -44.8L-145.8 -42L-148.2 -38.8L-149.9 -35.6L-151 -32.4L-154.4 -18L-155.5 -11.6L-156 -6L-156.3 -0.4L-156 6L-155.5 11.6L-154.4 18L-152.8 25.2L-150.8 33.2L-149.9 35.6L-148.7 38L-147.6 39.8L-146 41.8L-144.2 43.6L-142.3 45.2L-138.2 47.6L-134.8 49.1L-125.5 52.4L-116.4 55.3L-108.4 57.1Z';
const Shroud = () => <><path d={BODY} />{FANS.map((x) => <circle key={x} cx={x} r='45' />)}</>;
const FLAT = 'matrix(0.92 0 -0.42 0.62 0 0)'; // laid on the table

const STEPS = [
  ['Three circles and a bar', <>{FANS.map((x) => <circle key={x} cx={x} r='58' />)}<rect x='-148' y='-45' width='296' height='90' rx='14' /></>],
  ['Melted into one outline, with three openings', <Shroud key='flat' />],
  ['Pulled up into a solid', <>{[14, 0].map((y) => <g key={y} transform={`translate(0 ${y - 7})`}><g transform={FLAT}><Shroud /></g></g>)}</>],
];

export default function Outlines() {
  return (
    <div className='mc-outlines'>
      {STEPS.map(([text, drawing]) => (
        <figure key={text}>
          <svg viewBox='-170 -66 340 132' aria-hidden>{drawing}</svg>
          <figcaption>{text}</figcaption>
        </figure>
      ))}
    </div>
  );
}
