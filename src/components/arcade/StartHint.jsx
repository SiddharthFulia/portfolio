// The note on the board of a game that waits for the first move: what to do,
// in words for a finger or for a keyboard. It lets every touch through.
//   <StartHint title="Race the monkey" text="Jump gaps, slide under vines." tap="Tap to run" keys="Press an arrow key" />

export default function StartHint({
  title,
  text,
  tap = 'Press a button to start', // on touch screens
  keys = 'Press any key to start', // with a keyboard
  low = false,                     // below the middle, where the game writes its own "Level 1"
}) {
  return (
    <div className="start-hint" data-low={low || undefined}>
      <div>
        {title ? <h2>{title}</h2> : null}
        {text ? <p>{text}</p> : null}
        <p className="start-hint-go"><span className="for-touch">{tap}</span><span className="for-keys">{keys}</span></p>
      </div>
    </div>
  )
}
