// The one place where a sound of the audio page is seen and heard: a sample at
// first, then the visitor's own file, the work on it, and what came out of it.
import { useRef, useState } from 'react'
import { Upload } from 'antd'
import {
  AudioOutlined, CloseOutlined, CopyOutlined, DownloadOutlined, ExpandAltOutlined, FolderOpenOutlined, ReloadOutlined,
} from '@ant-design/icons'
import { STEMS } from '../../data/audioStudio'
import { notice } from '../../lib/notice'
import AudioRecorder from '../AudioRecorder'
import { Arrive } from '../redesign/motion'
import { LogLines } from '../studio/JobLog'
import Player from '../studio/Player'
import { Button, WorkerWait } from '../ui'
import OrderLog from '../order/OrderLog'
import Says from './Says'
import './audio.css'

export const PickSound = ({ accept = 'audio/*', onFile, children }) => (
  <Upload accept={accept} multiple={false} showUploadList={false} beforeUpload={onFile}>{children}</Upload>
)

export const copyText = async (text) => {
  try { await navigator.clipboard.writeText(text); notice.success('Copied') }
  catch { notice.error('Could not copy. Select the text and copy it by hand.') }
}

/** The dark panel with a light behind it that follows the loudness. */
export function Deck({ shows, drop, children, deckRef }) {
  const [over, setOver] = useState(false)
  const target = drop ? {
    onDragOver: (e) => { e.preventDefault(); setOver(true) },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false) },
    onDrop: (e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) drop(f) },
  } : {}
  return (
    <div ref={deckRef} data-theme="dark" className="st-deck" data-shows={shows} data-drop={over || undefined} {...target}>
      <span aria-hidden className="st-deck-light" />
      {children}
    </div>
  )
}

/** Bars that keep moving while nobody knows yet how it will sound. */
export const Guessing = () => (
  <span aria-hidden className="st-guess">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ '--i': i, '--n': (i * 37) % 11 }} />)}</span>
)

// Four tracks to look at before there is a song. Drawn, not a real result.
const DRAWN = {
  vocals: [0, 0, 20, 55, 80, 62, 40, 70, 90, 66, 30, 8, 0, 0, 34, 72, 96, 78, 50, 64, 88, 60, 24, 0, 0, 12, 48, 84, 70, 44, 20, 0],
  drums: [95, 20, 8, 40, 70, 14, 30, 10, 95, 20, 8, 40, 70, 14, 46, 28, 95, 20, 8, 40, 70, 14, 30, 10, 95, 20, 8, 40, 70, 50, 62, 80],
  bass: [60, 62, 58, 30, 64, 66, 60, 34, 52, 54, 50, 26, 70, 72, 66, 40, 60, 62, 58, 30, 64, 66, 60, 34, 52, 54, 50, 26, 70, 72, 66, 40],
  other: [30, 36, 42, 48, 52, 56, 58, 60, 58, 54, 48, 44, 40, 38, 40, 44, 50, 56, 60, 62, 62, 60, 56, 50, 44, 40, 38, 40, 44, 50, 54, 56],
}

const Lanes = () => (
  <Arrive how="row">
    <div aria-hidden className="st-lanes">
      {STEMS.map((s) => (
        <div key={s.key} className="st-lane" style={{ '--hue': s.hue }}>
          <b>{s.label}</b>
          <span className="st-lane-drawn">{DRAWN[s.key].map((h, i) => <i key={i} style={{ height: `${Math.max(6, h)}%` }} />)}</span>
        </div>
      ))}
    </div>
  </Arrive>
)

export default function SoundDeck({
  text, sample, autoPlay, invite, accept, onFile, onRecord, recordFor,
  source, sourceName, isVideo, clearSource,
  result, transcript, stems, wantedLyrics, by, onSave, onReset,
  working, job, sending, openLog, error, onRetry, onBack,
}) {
  const deck = useRef(null)
  const says = useRef(null)
  const [recording, setRecording] = useState(false)
  const loud = (v) => deck.current?.style.setProperty('--loud', v.toFixed(3))
  const follow = { onLevel: loud, onTime: (done) => says.current?.at(done) }
  const done = result || stems || typeof transcript === 'string'
  const shows = working ? 'work' : error ? 'error' : done ? 'result' : source ? 'source' : 'idle'

  const pick = (first) => (
    <>
      <PickSound accept={accept} onFile={onFile}>
        <Button variant={first ? 'primary' : 'subtle'} className={first ? 'min-h-[48px] !px-5 font-semibold' : 'st-link'} icon={first ? <FolderOpenOutlined /> : undefined}>
          {first ? 'Choose a file' : 'Replace'}
        </Button>
      </PickSound>
      {first && onRecord && <Button className="min-h-[48px] !px-5" icon={<AudioOutlined />} onClick={() => setRecording(true)}>Record</Button>}
    </>
  )

  return (
    <div className="min-w-0">
      <Deck deckRef={deck} shows={shows} drop={working ? undefined : onFile}>
        {shows === 'idle' && (sample ? (
          <>
            <Says key={sample.id} ref={says} text={sample.text} peaks={sample.kind === 'tts' ? sample.peaks : undefined} />
            <Player key={`play ${sample.id} ${sample.plays || ''}`} size="lg" autoPlay={autoPlay} primary={!invite} src={`/cards/audio/${sample.id}.mp3`}
              peaks={sample.peaks} seconds={sample.seconds} label={sample.name} {...follow}>
              {invite && pick(true)}
            </Player>
          </>
        ) : (
          <>
            {invite.lanes ? <Lanes /> : <Guessing />}
            <div className="st-invite">
              <p className="st-invite-title">{invite.title}</p>
              <p>{invite.text}</p>
              <div>{pick(true)}</div>
            </div>
          </>
        ))}

        {shows === 'source' && (
          <>
            <p className="st-deck-name">{sourceName}</p>
            {isVideo
              ? <video src={source} controls className="st-deck-video" />
              : <Player key={source.length} size="lg" src={source} label="your file" {...follow}>{pick(false)}<Remove onClick={clearSource} /></Player>}
            {isVideo && <div className="st-sound-more">{pick(false)}<Remove onClick={clearSource} /></div>}
          </>
        )}

        {shows === 'work' && (
          <>
            {text ? <Says text={text} className="opacity-70" /> : <p className="st-deck-name">{sourceName}</p>}
            <Guessing />
            <div className="min-h-[48px] text-[15px]" aria-live="polite">
              {sending ? <span className="font-medium text-ink-1">Listening</span>
                : job?.jobId ? <WorkerWait inline source="sound" working={job.status === 'processing'} sign={job.logs?.length} />
                  : <span className="font-medium text-ink-1">Sending</span>}
            </div>
          </>
        )}

        {shows === 'result' && (
          typeof transcript === 'string' ? (
            <>
              <div data-lenis-prevent className="st-deck-scroll"><Says ref={says} text={transcript || 'No speech was found.'} /></div>
              {source && !isVideo
                ? <Player size="lg" primary={false} src={source} label="your file" {...follow}><Copy text={transcript} /><Again onClick={onReset} /></Player>
                : <div className="st-sound-more"><Copy text={transcript} /><Again onClick={onReset} /></div>}
            </>
          ) : stems ? (
            <>
              <div className="st-lanes">
                {STEMS.map((s) => (
                  <div key={s.key} className="st-lane" style={{ '--hue': s.hue }}>
                    <b>{s.label}</b>
                    {stems[s.key]
                      ? <Player src={stems[s.key]} label={s.label} onLevel={loud}>
                          <Button variant="subtle" className="st-tool" icon={<DownloadOutlined />} title={`Save ${s.label}`} aria-label={`Save ${s.label}`} onClick={() => onSave(stems[s.key], s.key)} />
                        </Player>
                      : <p className="text-sm text-ink-2">Not in this song</p>}
                  </div>
                ))}
              </div>
              {onReset && <div className="st-sound-more"><Again onClick={onReset} /></div>}
            </>
          ) : (
            <>
              {text ? <Says key={text} ref={says} text={text} /> : <span />}
              <Player size="lg" src={result} label="the result" {...follow}>
                <Button className="min-h-[48px] !px-5 font-semibold" icon={<DownloadOutlined />} onClick={() => onSave(result)}>Download</Button>
                <Again onClick={onReset} />
              </Player>
            </>
          )
        )}

        {shows === 'error' && (
          <div role="alert" className="st-invite mo-nudge my-auto">
            <p className="st-invite-title">That did not work</p>
            <p className="break-words">{error}</p>
            <div>
              <Button variant="primary" className="min-h-[48px] !px-5 font-semibold" icon={<ReloadOutlined />} onClick={onRetry}>Try again</Button>
              <Button className="min-h-[48px] !px-5" onClick={onBack}>Back</Button>
            </div>
          </div>
        )}

        {recording && (
          <div className="st-deck-over">
            <AudioRecorder start maxSeconds={recordFor} onComplete={onRecord} onClose={() => setRecording(false)} />
          </div>
        )}
      </Deck>

      {job?.jobId && ['work', 'result', 'error'].includes(shows) && <OrderLog className="mt-5" queue="audio" job={job.jobId} state={job.status} />}
      {shows === 'work' && job?.jobId && job.status !== 'queued' && (
        <div className="mo-unfold mt-5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="st-label">What the machine says</h2>
            <Button variant="subtle" className="st-link" icon={<ExpandAltOutlined />} onClick={openLog}>Larger</Button>
          </div>
          <LogLines logs={job.logs} />
        </div>
      )}
      {shows === 'result' && stems && (stems.lyrics ? (
        <div className="mo-unfold mt-6">
          <div className="flex items-center justify-between gap-3">
            <h2>Lyrics</h2>
            <Button variant="subtle" className="st-link" icon={<CopyOutlined />} onClick={() => copyText(stems.lyrics)}>Copy</Button>
          </div>
          <p className="mt-2 max-w-[62ch] whitespace-pre-wrap text-base leading-relaxed text-ink-2">{stems.lyrics}</p>
        </div>
      ) : wantedLyrics && <p className="st-note mt-3">No lyrics were heard in this song.</p>)}
      {(shows === 'idle' ? sample && !invite : shows === 'result') && by && <p className="st-note mt-3">{shows === 'idle' ? `Made here with ${by}.` : by}</p>}
    </div>
  )
}

const Remove = ({ onClick }) => <Button variant="subtle" className="st-tool" icon={<CloseOutlined />} title="Remove the file" aria-label="Remove the file" onClick={onClick} />
const Again = ({ onClick }) => onClick && <Button variant="subtle" className="st-tool" icon={<CloseOutlined />} title="Start over" aria-label="Start over" onClick={onClick} />
const Copy = ({ text }) => <Button variant="primary" className="min-h-[48px] !px-5 font-semibold" icon={<CopyOutlined />} disabled={!text} onClick={() => copyText(text)}>Copy</Button>
