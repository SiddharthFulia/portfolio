// What both the upload and the live tab show once a session runs:
//
//   <Pair left={…} right={…} dock={…} />   two pictures side by side in one card
//   <Finished info={end} picture={…}>      what the recording holds, and where to go
import { Link } from 'react-router-dom'
import { PlayCircleOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import { Roll } from '../redesign/motion'
import { fmtDuration } from './constants'
import '../../styles/sight.css'

export function Pair({ left, right, leftName, rightName, dock }) {
  return (
    <section className='sight-card'>
      <div className='film-pair' data-theme='dark'>
        <figure><div>{left}</div><figcaption>{leftName}</figcaption></figure>
        <figure><div>{right}</div><figcaption>{rightName}</figcaption></figure>
      </div>
      <div className='flex min-h-[76px] flex-wrap items-center gap-3 p-3 sm:p-4'>{dock}</div>
    </section>
  )
}

export function Finished({ info, picture, children }) {
  const r = info.recording || {}
  const people = r.peak_people ?? r.peakPeople ?? 0
  const alerts = r.alertCount ?? r.alert_count ?? 0
  const facts = [
    ['Length', fmtDuration(r.duration_s ?? r.durationS)],
    ['Pictures read', r.frames ?? '—'],
    ['Most people at once', people],
    ['Alerts', alerts],
  ]
  return (
    <section className={`sight-card mo-unfold ${picture ? 'grid lg:grid-cols-2' : ''}`}>
      {picture && <div className='film-still' data-theme='dark'>{picture}</div>}
      <div className='p-6 sm:p-8'>
        <h2 className='text-[clamp(1.6rem,2.6vw,2.1rem)] font-extrabold leading-tight tracking-tight'>Your recording is saved</h2>
        <dl className='mt-5 grid grid-cols-2 gap-x-8 gap-y-4'>
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt className='text-[15px] text-ink-2'>{name}</dt>
              <dd className='mt-0.5 text-[28px] font-bold leading-none tabular-nums'><Roll value={value} /></dd>
            </div>
          ))}
        </dl>
        <div className='mt-7 flex flex-wrap items-center gap-3'>
          {info.dbId && (
            <Link to={`/ai/vision/sentinel/r/${info.dbId}`} tabIndex={-1}>
              <Button variant='primary' size='large' icon={<PlayCircleOutlined />}>Open the replay</Button>
            </Link>
          )}
          {children}
        </div>
      </div>
    </section>
  )
}
