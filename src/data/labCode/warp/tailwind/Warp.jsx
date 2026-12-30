// Stars that stretch into light at the press of a button. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef, useState } from 'react'
import { startWarp } from './startWarp'

const BUTTON = [
  'absolute inset-x-0 bottom-6 mx-auto min-h-[52px] w-fit cursor-pointer rounded-full px-8',
  'bg-amber-400 font-semibold text-amber-950 hover:bg-amber-300',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-white',
].join(' ')

export default function Warp({ stars = 1000, cruise = 4, warp = 50 }) {
  const canvas = useRef(null)
  const flight = useRef(null)
  const [engaged, setEngaged] = useState(false)

  useEffect(() => {
    flight.current = startWarp(canvas.current, { stars, cruise, warp })
    return () => flight.current.stop()
  }, [stars, cruise, warp])

  const toggle = () => {
    flight.current.engage(!engaged)
    setEngaged(!engaged)
  }

  return (
    <div className="relative h-[min(70vh,560px)] overflow-hidden rounded-2xl bg-[#000010]">
      <canvas ref={canvas} className="block h-full w-full" />
      <button type="button" className={BUTTON} onClick={toggle}>
        {engaged ? 'Drop out of warp' : 'Engage warp drive'}
      </button>
    </div>
  )
}
