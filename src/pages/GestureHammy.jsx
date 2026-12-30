// A hamster with fifteen moods. Hands, face and arms come from src/lib/hands,
// what they mean from components/vision/gestures.js.
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GestureBoard from '../components/vision/GestureBoard'
import { NODDED, TURNED_HAM, hamGesture } from '../components/vision/gestures'
import useGesture from '../components/vision/useGesture'

const MEMES = {
  default:      'pokerham.jpg',
  thumbs_up:    'thumb.jpg',
  thumbs_down:  'thumbs down.jpg',
  side_eye:     'sideyee.jpg',
  fist_by_head: 'happylollypop.webp',
  two_hands:    '2 arms out .jpg',
  glasses:      'discord mod.jpg',
  bicep:        'bicep.jpg',
  cross_arms:   'cross arms .jpg',
  finger_mouth: 'one finger mouth .jpg',
  nerd:         'nerd.jpg',
  shy:          'cinamoroll ham.jpg',
  thinking:     'think .jpg',
  hug:          'plushie.jpg',
  sad:          'look down side .jpg',
}
const memeUrl = (g) => `/gesture-hammy/${encodeURI(MEMES[g] || MEMES.default)}`

const OPEN = { thumb: true, index: true, middle: true, ring: true, pinky: true }
const happy = { mood: 'happy', features: { smiling: true } }
// What to do, and how the drawn figure does it (see Puppet).
const GESTURES = [
  { id: 'default', name: 'Poker face', how: 'Do nothing at all.', pose: {} },
  { id: 'thumbs_up', name: 'Thumbs up', how: 'Thumb up, away from your face.', pose: { hands: [null, [318, 196, 62]], fingers: { thumb: true }, face: happy } },
  { id: 'thumbs_down', name: 'Thumbs down', how: 'Thumb down, away from your face.', pose: { hands: [null, [322, 186, -74]], fingers: { thumb: true }, face: { mood: 'angry' } } },
  { id: 'fist_by_head', name: 'Lollipop', how: 'A fist beside your head.', pose: { hands: [null, [288, 150, -8]], face: happy } },
  { id: 'glasses', name: 'Glasses', how: 'Pinch thumb and index next to your eye.', pose: { hands: [null, [258, 148, -14]], pinch: true } },
  { id: 'finger_mouth', name: 'Finger to mouth', how: 'Index finger near your mouth.', pose: { hands: [null, [212, 190, 0]], fingers: { index: true } } },
  { id: 'nerd', name: 'Nerd', how: 'Index finger up, away from your mouth.', pose: { hands: [null, [312, 172, 0]], fingers: { index: true } } },
  { id: 'bicep', name: 'Bicep', how: 'Bend your elbow, wrist above the shoulder.', pose: { hands: [null, [332, 150, -12]], elbows: [null, [372, 268]], face: happy } },
  { id: 'cross_arms', name: 'Crossed arms', how: 'Both wrists together at your chest.', pose: { hands: [[232, 246, 52], [168, 246, -52]], elbows: [[118, 300], [282, 300]], face: { mood: 'angry' } } },
  { id: 'shy', name: 'Shy', how: 'One hand on each cheek.', pose: { hands: [[126, 178, 16], [274, 178, -16]], fingers: OPEN, face: happy } },
  { id: 'thinking', name: 'Thinking', how: 'Hands together at your chin.', pose: { hands: [[184, 222, 12], [216, 222, -12]], face: { mood: 'neutral' } } },
  { id: 'hug', name: 'Hug', how: 'Hands together, below your face.', pose: { hands: [[178, 266, 26], [222, 266, -26]], face: happy } },
  { id: 'sad', name: 'Sad', how: 'Look down.', pose: { nod: 1, face: { mood: 'sad' } } },
  { id: 'two_hands', name: 'Truck', how: 'Show both open hands.', pose: { hands: [[78, 176, -6], [322, 176, 6]], fingers: OPEN, face: { mood: 'surprised', features: { mouthOpen: 0.4 } } } },
  { id: 'side_eye', name: 'Side eye', how: 'Turn your head to the side.', pose: { turn: 1 } },
].map((g) => ({ ...g, src: memeUrl(g.id) }))

const ALSO = ['face', 'pose']

export default function GestureHammy() {
  const { cam, gesture, face } = useGesture(hamGesture, ALSO)

  return (
    <div className='relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1'>
      <AmbientBackdrop hues={['var(--cat-game)', 'var(--rose)']} />
      <div className='sight-font relative mx-auto max-w-container px-5 sm:px-6'>
        <header className='mb-6'>
          <SplitHeading as='h1' className='text-h1' text='Fifteen moods, *one dramatic hamster*' />
          <p className='mt-3 text-[16px] leading-snug text-ink-2'>Hands, head and arms all count. Your camera picture stays on this device.</p>
        </header>
        <GestureBoard
          gestures={GESTURES} seen={gesture} pictureOf={memeUrl}
          cam={cam} numbers={face ? `Turned ${Math.abs(face.yaw).toFixed(0)}° of ${TURNED_HAM}°, down ${Math.max(0, face.pitch).toFixed(0)}° of ${NODDED}°` : 'No face in the picture'}
        />
      </div>
    </div>
  )
}
