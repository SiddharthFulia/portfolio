// A small picture of one of the ten people of casts.js, drawn here: the same
// skin, hair and clothes as the figures in the runners (runner/people.js).
//   <Portrait id="kwame" size={44} />

const Bust = ({ fill, d = 'M7 66C7 53 17 48.5 26 46.5H38C47 48.5 57 53 57 66Z' }) => <path d={d} fill={fill} />
const Lines = ({ d, color, w = 1.6, ...more }) => <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" {...more} />

// Neck, ears, head, a soft shade on the side away from the light, eyes and mouth.
function Head({ skin, dark, brow, lips, rx = 12.4, ry = 13.6, y = 28.5, eye = '#2a1a14', wide = 5.2 }) {
  const e = y + 0.8
  return (
    <>
      <path d="M27 36H37V47.5C37 50 27 50 27 47.5Z" fill={dark} />
      <ellipse cx={32 - rx} cy={e + 1} rx="2.4" ry="3.1" fill={dark} />
      <ellipse cx={32 + rx} cy={e + 1} rx="2.4" ry="3.1" fill={dark} />
      <ellipse cx="32" cy={y} rx={rx} ry={ry} fill={skin} />
      <path d={`M35 ${y - ry + 0.4}A${rx} ${ry} 0 0 1 33 ${y + ry}C41 ${y + 8} 41.5 ${y - 6} 35 ${y - ry + 0.4}Z`} fill={dark} opacity="0.5" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={32 + s * wide} cy={e} rx="1.7" ry="2.1" fill={eye} />
          <circle cx={32 + s * wide + 0.6} cy={e - 0.8} r="0.55" fill="#fff" />
          {brow && <Lines d={`M${32 + s * (wide - 2.4)} ${e - 4.6}Q${32 + s * wide} ${e - 6} ${32 + s * (wide + 2.6)} ${e - 4.5}`} color={brow} w="1.5" />}
        </g>
      ))}
      <Lines d={`M28.6 ${e + 7}Q32 ${e + 9.6} 35.4 ${e + 7}`} color={lips} w="1.5" />
    </>
  )
}

const CURLS = [[18, 25, 6], [17, 18, 6.5], [21, 11.5, 6.5], [28, 7.5, 6.5], [36, 7.5, 6.5], [43, 11.5, 6.5], [47, 18, 6.5], [46, 25, 6], [18.5, 32, 5], [45.5, 32, 5], [32, 13, 9]]
const LOCS = [[20.6, 25], [20.2, 20.6], [22, 16.6], [25, 13.8], [28.6, 12.4], [32, 12], [35.4, 12.4], [39, 13.8], [42, 16.6], [43.8, 20.6], [43.4, 25]]
const DOTS = [[22.5, 17.5, 1.5], [28, 11.5, 1.6], [33, 17, 1.7], [38.5, 11.8, 1.5], [42.5, 18, 1.4]]

const PEOPLE = {
  ines: { back: '#3b5b78', draw: () => (
    <>
      <path d="M13.5 30C11 13 21 6.5 32 6.5S53 13 50.5 30C50.5 38 49 43.5 44 45H20C15 43.5 13.5 38 13.5 30Z" fill="#2b1c19" />
      <Bust fill="#eda52a" />
      <Lines d="M19 50L43 66" color="#2b4a66" w="3.4" />
      <Head skin="#bf7a52" dark="#9b5b3a" brow="#1d1411" lips="#8c352f" />
      <path d="M24.5 44.5C28 47.5 36 47.5 39.5 44.5L41 49C36 52.5 28 52.5 23 49Z" fill="#c8382f" />
      <path d="M18.6 31C17.4 18 24 12 32.6 12C41.6 12 46.4 19 45.4 31C42.6 27.6 38.4 24 35.8 18.6C32.4 24 25 27.6 18.6 31Z" fill="#2b1c19" />
      <Lines d="M35.8 17.4C38 12.6 41 12.8 44 15.4M33 11.6C27 11.8 23 14.6 21 19" color="#4a332d" w="1.2" />
    </>
  ) },
  anton: { back: '#56607f', draw: () => (
    <>
      <path d="M14 33C9.5 30 13 25 13.6 20C14.6 11.5 22.5 7.5 32 7.5S49.4 11.5 50.4 20C51 25 54.5 30 50 33L42 28H22Z" fill="#dcdbe2" />
      <Bust fill="#f5f1ea" />
      <path d="M6 66C6 53.5 15 49 24.5 47L31 66ZM58 66C58 53.5 49 49 39.5 47L33 66Z" fill="#28304c" />
      <Head skin="#e8bd9c" dark="#c8967a" brow="#d8d7dd" lips="#a35c50" ry={14.6} y={28} eye="#3f5f75" />
      <path d="M20 24C19.4 15.5 25 11.6 32 11.6S44.6 15.5 44 24C42.6 17.4 38.6 14.8 32 14.8S21.4 17.4 20 24Z" fill="#dcdbe2" />
      <path d="M32 50.5L26 47.4V53.6ZM32 50.5L38 47.4V53.6Z" fill="#a32c41" />
      <circle cx="32" cy="50.5" r="1.7" fill="#7f1f31" />
    </>
  ) },
  marta: { back: '#4a5f7d', draw: () => (
    <>
      <path d="M18.4 24H45.6V33C45.6 36 43.6 37 42.6 34L41 26H23L21.4 34C20.4 37 18.4 36 18.4 33Z" fill="#b4552a" />
      <Bust fill="#ece7dd" />
      <path d="M17 66V50.6L25.4 47.2L32 57L38.6 47.2L47 50.6V66Z" fill="#f4772a" />
      <Lines d="M25.4 47.4L32 57L38.6 47.4M32 57V66" color="#c9540f" w="1.4" />
      <Head skin="#e8b293" dark="#c98768" brow="#97471f" lips="#a34b40" y={30} rx={12.8} eye="#355a3e" />
      <path d="M17 23.5C17 11.6 24 6 32 6S47 11.6 47 23.5Z" fill="#f7f3e8" />
      <path d="M37 7C44 9.4 47 15.4 47 23.5H41.5C41.8 16 40.6 10.6 37 7Z" fill="#cfcabd" />
      <rect x="17" y="19.4" width="30" height="3.6" fill="#2f3340" />
      <rect x="12.6" y="22.6" width="38.8" height="4" rx="2" fill="#f7f3e8" />
      <circle cx="32" cy="16" r="5.4" fill="#2f3340" />
      <circle cx="32" cy="16" r="3.6" fill="#ffe08a" />
    </>
  ) },
  noor: { back: '#5d4a83', draw: () => (
    <>
      {CURLS.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} fill="#3a2322" />)}
      <Bust fill="#a486e6" />
      <path d="M25.4 46.6H38.6L41 66H23Z" fill="#2f2a45" />
      <Head skin="#87543a" dark="#653a27" brow="#1c1110" lips="#5e2028" y={30} />
      {CURLS.slice(1, 7).map(([x, y]) => <circle key={x} cx={x + (32 - x) * 0.34} cy={y + 5} r="4.4" fill="#3a2322" />)}
      {CURLS.slice(1, 7).map(([x, y]) => <Lines key={x} d={`M${x - 2} ${y - 1.4}Q${x} ${y - 3.6} ${x + 2.4} ${y - 1.6}`} color="#6b4640" w="1.1" />)}
      <Lines d="M12.6 28C9 9 19 2.6 32 2.6S55 9 51.4 28" color="#ffd9a0" w="2.8" />
      <rect x="9.6" y="24" width="6.6" height="11.4" rx="3.2" fill="#ff8a5c" />
      <rect x="47.8" y="24" width="6.6" height="11.4" rx="3.2" fill="#ff8a5c" />
    </>
  ) },
  teo: { back: '#7a5a49', draw: () => (
    <>
      <Bust fill="#f7f2e6" d="M4 66C4 53 15 48.6 26 46.5H38C49 48.6 60 53 60 66Z" />
      <path d="M22 66V57.4C26 55.6 38 55.6 42 57.4V66Z" fill="#3e6fb0" />
      <Head skin="#e2aa80" dark="#bf835b" brow="#4a3429" lips="#8e4238" rx={13.6} ry={13.4} y={30} />
      <path d="M18 22H22V31C20 32 18.2 31 18 28ZM46 22H42V31C44 32 45.8 31 46 28Z" fill="#4a3429" />
      <path d="M32 34.6C28 32.8 24.6 34.4 23.6 37.6C27 38.6 30.4 38.2 32 36.8C33.6 38.2 37 38.6 40.4 37.6C39.4 34.4 36 32.8 32 34.6Z" fill="#4a3429" />
      <path d="M15.6 14.4C12.8 8 19 4.6 23 6C26 2.6 38 2.6 41 6C45 4.6 51.2 8 48.4 14.4Z" fill="#fffaf0" />
      <path d="M17.4 13.6H46.6L45.6 23.4H18.4Z" fill="#ece5d5" />
      <Lines d="M24 15.6V21.6M32 15.6V21.6M40 15.6V21.6" color="#d3cab6" w="1.1" />
    </>
  ) },
  hedda: { back: '#4d6d5c', draw: () => (
    <>
      <path d="M18.6 22H45.4V31C46.6 36.6 43 38.6 41.6 35L40 26H24L22.4 35C21 38.6 17.4 36.6 18.6 31Z" fill="#dfe1ea" />
      <Bust fill="#4f86c4" />
      <path d="M16 66V51L24.6 47.4L31 66ZM48 66V51L39.4 47.4L33 66Z" fill="#c98f3a" />
      <path d="M25 44.6H39V49.6C36 52 28 52 25 49.6Z" fill="#6b9fd8" />
      <Head skin="#efc9ab" dark="#cf9d80" lips="#a65a50" y={30} eye="#3a5f50" />
      <path d="M19.6 26C20 19 26 18 32 18S44 19 44.4 26C41 21.6 37 21.4 32 21.4S23 21.6 19.6 26Z" fill="#dfe1ea" />
      {[26.6, 37.4].map((x) => <circle key={x} cx={x} cy="30.8" r="4.5" fill="#fff" fillOpacity="0.14" stroke="#c9973a" strokeWidth="1.3" />)}
      <Lines d="M31.1 30.2Q32 29.4 32.9 30.2" color="#c9973a" w="1.3" />
      <path d="M20 19C20 8.6 25 5 32 5S44 8.6 44 19Z" fill="#e6bd68" />
      <path d="M20 14.4H44L44.4 19H19.6Z" fill="#d2483a" />
      <path d="M3.6 23.6C10 17.4 21 17.4 32 17.4S54 17.4 60.4 23.6C54 25.2 42 21.8 32 21.8S10 25.2 3.6 23.6Z" fill="#edc97c" />
    </>
  ) },
  kwame: { back: '#8a6a3d', draw: () => (
    <>
      <ellipse cx="32" cy="25" rx="13.6" ry="14.4" fill="#1b1416" />
      <Bust fill="#efe2c4" />
      <path d="M6 66C6 53.5 15 49 24.5 46.8L30 66ZM58 66C58 53.5 49 49 39.5 46.8L34 66Z" fill="#b5432f" />
      <path d="M24.5 46.8L21 52L30 66ZM39.5 46.8L43 52L34 66Z" fill="#7d2b25" />
      <Lines d="M22 49.4L37 66" color="#4a2d1f" w="2.6" />
      <Head skin="#5b3829" dark="#40261b" brow="#120c0d" lips="#8a3f34" y={29} eye="#140d0b" />
      {LOCS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.7" fill="#221a1c" />)}
      <path d="M27 35.4C28.6 33.8 35.4 33.8 37 35.4L36.4 36.2H27.6Z" fill="#120c0d" />
      <path d="M28.6 39.8H35.4C35.4 43.6 33.6 45.2 32 45.2S28.6 43.6 28.6 39.8Z" fill="#120c0d" />
      {[26.8, 37.2].map((x) => <ellipse key={x} cx={x} cy="29.8" rx="2.5" ry="2.7" fill="#fff" />)}
      {[26.8, 37.2].map((x) => <circle key={x} cx={x + 0.1} cy="30" r="1.6" fill="#140d0b" />)}
    </>
  ) },
  ayla: { back: '#416b6b', draw: () => (
    <>
      <circle cx="32" cy="8.4" r="6" fill="#3b2417" />
      <path d="M17.4 30C15.6 16 23 10.4 32 10.4S48.4 16 46.6 30L43 33H21Z" fill="#3b2417" />
      <Bust fill="#d2946a" />
      <path d="M17 66C17 58 20.4 53.6 23.4 48.4C27 52.6 37 52.6 40.6 48.4C43.6 53.6 47 58 47 66Z" fill="#f2efe6" />
      <Lines d="M42.6 48.2L17 66" color="#ff4f8b" w="5.4" />
      <Lines d="M39 47.6L41.6 51.6M34.6 50.8L37.4 54.8M30.2 53.8L33 57.8M25.8 56.8L28.6 60.8" color="#c42f66" w="1.2" />
      <Head skin="#d2946a" dark="#ad6f47" brow="#2c1a11" lips="#96463a" y={29} />
      <path d="M18.8 29.6C17.6 18.6 24 13.4 32 13.4S46.4 18.6 45.2 29.6L42.4 25.4L40 27.2L37 22.8L33.6 25.6L30 22.4L26.6 26.6L23.8 24.2L21.8 28.4Z" fill="#3b2417" />
      <rect x="27" y="11.2" width="10" height="2.8" rx="1.4" fill="#ffb13d" />
    </>
  ) },
  bruno: { back: '#5b6b3f', draw: () => (
    <>
      <Bust fill="#e9eef2" d="M4 66C4 53 15 48.6 26 46.5H38C49 48.6 60 53 60 66Z" />
      <Lines d="M12 52V66M20 48.6V66M28 47V66M36 47V66M44 48.6V66M52 52V66M6 58H58M10 52.6H54" color="#3f7fb5" w="2.2" strokeOpacity="0.8" />
      <Head skin="#dd9c76" dark="#b9724f" lips="#8a3b30" y={29.6} rx={13} eye="#34566b" />
      <path d="M18.6 28C20.4 32 22.4 33 25 33.4C28 31.8 36 31.8 39 33.4C41.6 33 43.6 32 45.4 28C46.6 42 40.6 50.6 32 50.6S17.4 42 18.6 28Z" fill="#7a4325" />
      <Lines d="M29 38Q32 40.2 35 38" color="#f0b9a4" w="1.6" />
      <path d="M32 35.6C29 34 25.6 34.6 24 36.6M32 35.6C35 34 38.4 34.6 40 36.6" fill="none" stroke="#5d3019" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17.6 23.6C17 11.6 24 7 32 7S47 11.6 46.4 23.6Z" fill="#d8433a" />
      {DOTS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff1d8" />)}
      <rect x="16.4" y="21.6" width="31.2" height="4.4" rx="2.2" fill="#b8352d" />
    </>
  ) },
  lin: { back: '#8a4b43', draw: () => (
    <>
      <Lines d="M21 12L45 5.6" color="#ff6f4f" w="1.9" />
      <circle cx="45.6" cy="5.4" r="2.3" fill="#ff6f4f" />
      <ellipse cx="32" cy="9.4" rx="7.4" ry="6" fill="#1d1d27" />
      <path d="M17 31C15 16.6 23 11 32 11S49 16.6 47 31L46.4 40C44 40 43 36 42.6 32H21.4C21 36 20 40 17.6 40Z" fill="#1d1d27" />
      <Bust fill="#fbf3e4" />
      <Lines d="M24 48L42 66M40 48L22 66" color="#2f8f9d" w="2" />
      <Head skin="#f2cdad" dark="#d29f80" brow="#1d1d27" lips="#b3544c" y={29.6} />
      <path d="M19.4 28.6C18 18 24 13.6 32 13.6S46 18 44.6 28.6C43.6 26.2 42.6 24.6 41.6 24.2C36 25.6 28 25.6 22.4 24.2C21.4 24.6 20.4 26.2 19.4 28.6Z" fill="#1d1d27" />
      <Lines d="M25 15.6C22.6 17 21.4 19.4 21.2 22" color="#4a4a5c" w="1.2" />
    </>
  ) },
}

export default function Portrait({ id, size = 40, className = '' }) {
  const { back, draw } = PEOPLE[id] ?? PEOPLE.ines
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`board-face ${className}`} aria-hidden="true">
      <rect width="64" height="64" fill={back} />
      <circle cx="22" cy="14" r="30" fill="#fff" opacity="0.13" />
      {draw()}
    </svg>
  )
}
