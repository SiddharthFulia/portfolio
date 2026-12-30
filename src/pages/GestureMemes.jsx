// Make a gesture at the camera and get the cat that fits. The hands and the face
// come from src/lib/hands, what they mean from components/vision/gestures.js.
import { useMemo } from 'react'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import PhotoTrail from '../components/effects/photo-trail/PhotoTrail'
import GestureBoard from '../components/vision/GestureBoard'
import { TURNED, catGesture } from '../components/vision/gestures'
import useGesture from '../components/vision/useGesture'

const GESTURE_MEMES = {
  rockstar:            ['cat.jpg'],
  default:             ['pokercat.jpg'],
  oneFingerUp:         ['profcat.jpg', 'professorcat.jpg'],
  fist:                ['punchcat.jpg'],
  shhh:                ['shhcat.jpg'],
  twoFingersTogether:  ['uwucat.jpg', 'uwucatt.jpg', 'fingers together muehehe .jpg'],
  handCoverFace:       ['hand cover face .jpg'],
  crashOutCat:         ['crashout cat .jpg'],
  twoHandsOnHead:      ['two hands on head .jpg'],
  handStretchedOut:    ['hand stretched out, palm facing up .jpg'],
  sideEyeCat:          ['side eye cat.jpg'],
}
const memeUrl = (name) => `/gesture-memes/${encodeURI(name)}`

const OPEN = { thumb: true, index: true, middle: true, ring: true, pinky: true }
const happy = { mood: 'happy', features: { smiling: true } }
// What to do, and how the drawn figure does it (see Puppet).
const GESTURES = [
  { id: 'default', name: 'Nothing in particular', how: 'Just look at the camera.', pose: {} },
  { id: 'fist', name: 'Fist', how: 'Curl all four fingers.', pose: { hands: [null, [312, 176, 6]], face: { mood: 'angry' } } },
  { id: 'rockstar', name: 'Rock star', how: 'Thumb and little finger out.', pose: { hands: [null, [312, 172, 8]], fingers: { thumb: true, pinky: true }, face: happy } },
  { id: 'oneFingerUp', name: 'One finger up', how: 'Only the index finger, away from your face.', pose: { hands: [null, [312, 172, 0]], fingers: { index: true } } },
  { id: 'shhh', name: 'Shhh', how: 'Index finger to your lips.', pose: { hands: [null, [212, 190, 0]], fingers: { index: true } } },
  { id: 'twoFingersTogether', name: 'Fingertips', how: 'Touch your index fingers together.', pose: { hands: [[136, 238, 84], [264, 238, -84]], fingers: { index: true }, face: { mood: 'sad' } } },
  { id: 'twoHandsOnHead', name: 'Hands on head', how: 'Both hands above your head.', pose: { hands: [[128, 74, 62], [272, 74, -62]], elbows: [[40, 150], [360, 150]], fingers: OPEN, face: { mood: 'surprised', features: { mouthOpen: 0.5 } } } },
  { id: 'crashOutCat', name: 'Crash out', how: 'Both hands beside your face.', pose: { hands: [[108, 158, 8], [292, 158, -8]], fingers: OPEN, face: { mood: 'angry', features: { mouthOpen: 0.7 } } } },
  { id: 'handCoverFace', name: 'Hide your face', how: 'Open hand where your mouth was.', pose: { hands: [null, [204, 196, 0, 0.86]], fingers: OPEN } },
  { id: 'handStretchedOut', name: 'High five', how: 'Open hand, all fingers out.', pose: { hands: [null, [312, 172, 0]], fingers: OPEN, face: happy } },
  { id: 'sideEyeCat', name: 'Side eye', how: 'Turn your head to the side.', pose: { turn: 1 } },
].map((g) => ({ ...g, src: memeUrl(GESTURE_MEMES[g.id][0]) }))
// The same ten cats, small, for the trail behind the heading.
const TRAIL = GESTURES.slice(1).map((g) => `/gesture-memes/small/${g.id}.webp`)

const FACE = ['face']

export default function GestureMemes() {
  const { cam, gesture, face } = useGesture(catGesture, FACE)

  // Picked once per gesture: the readout renders again and again, and
  // a fresh random pick each time made the picture flicker.
  const currentMeme = useMemo(() => {
    const list = GESTURE_MEMES[gesture] || GESTURE_MEMES.default
    return memeUrl(list[Math.floor(Math.random() * list.length)])
  }, [gesture])

  return (
    <div className='relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1'>
      <AmbientBackdrop hues={['var(--cat-game)', 'var(--accent)']} />
      <div className='sight-font mx-auto max-w-container px-5 sm:px-6'>
        <header className='mb-6'>
          <PhotoTrail pictures={TRAIL}>
            <SplitHeading as='h1' className='text-h1' text='Pull a face, *summon a cat*' />
            <p className='mt-3 text-[16px] leading-snug text-ink-2'>Ten gestures, ten cats. Your camera picture stays on this device.</p>
          </PhotoTrail>
        </header>
        <div className='relative'>
          <GestureBoard
            gestures={GESTURES} seen={gesture} pictureOf={(id) => (id === gesture && cam.running ? currentMeme : GESTURES.find(g => g.id === id).src)}
            cam={cam} numbers={face ? `Head turned ${Math.abs(face.yaw).toFixed(0)}°, side eye from ${TURNED}°` : 'No face in the picture'}
          />
        </div>
      </div>
    </div>
  )
}
