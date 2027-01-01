// The one place where a picture of the image tool is seen: a sample at first,
// then the visitor's photo, the work on it, and the result over the original.
// A photo can be dropped on it at any time.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload } from 'antd'
import {
  CameraOutlined, CloseOutlined, DownloadOutlined, ExpandAltOutlined, PictureOutlined,
  ReloadOutlined, RotateLeftOutlined, RotateRightOutlined, SwapOutlined, UndoOutlined,
} from '@ant-design/icons'
import CameraCapture, { transformImage } from '../CameraCapture'
import JobLogsAgentPlan from '../JobLogsAgentPlan'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Arrive, Result } from '../redesign/motion'
import Compare from '../studio/Compare'
import { LogLines } from '../studio/JobLog'
import { notice } from '../../lib/notice'
import { Button, WorkerWait } from '../ui'
import OrderLog from '../order/OrderLog'
import PcOff from '../ai/PcOff'

// Gemini refuses some photos of people; its reason is in the error text.
const REFUSED = /IMAGE_OTHER|IMAGE_SAFETY|^SAFETY$|=SAFETY|RECITATION|blockReason|PROHIBITED|finishReason=SAFETY/i

const VIEWS = [{ key: 'flat', label: 'Lines' }, { key: 'plan', label: 'Steps' }]

export const PickPhoto = ({ onFile, children }) => (
  <Upload accept="image/*" multiple={false} showUploadList={false} beforeUpload={onFile}>{children}</Upload>
)

/** What the GPU says while it works. Before that it has nothing to say. */
function Progress({ job, status, openLog }) {
  const [view, setView] = useState('flat')
  if (!job?.imageId || status === 'queued') return null
  return (
    <div className="mo-unfold mt-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <CategoryRail small kind="tabs" label="How to show the progress" options={VIEWS} value={view} onChange={setView} panelId="image-progress" />
        <Button variant="subtle" className="st-link" icon={<ExpandAltOutlined />} onClick={openLog}>Larger</Button>
      </div>
      <div id="image-progress">
        {view === 'plan' ? (
          <JobLogsAgentPlan lane="image" jobId={job.imageId} status={status} progressMessage={job.progressMessage} error={job.error} />
        ) : <LogLines logs={job.logs} />}
      </div>
    </div>
  )
}

export default function ImageStage({
  make = false, sample, frame, source, setSource, onFile, clear,
  job, working, error, onRetry, back, download, openLog,
}) {
  const navigate = useNavigate()
  const [camera, setCamera] = useState(false)
  const [over, setOver] = useState(false)
  const result = job?.outputUrl
  const before = make ? null : source || job?.sourceUrl
  const refused = !!error && REFUSED.test(error)
  const shows = result ? 'result' : working ? 'work' : error ? 'error' : before ? 'photo' : 'idle'

  const turn = async (how) => {
    try { setSource(await transformImage(source, how)) } catch (e) { notice.error(`That did not work: ${e.message}`) }
  }
  const animate = () => {
    const vault = job?.vault === 1 || job?.vault === true
    navigate(`/ai/video?image=${encodeURIComponent(result)}&fromImage=1&provider=optimized&mode=balanced${vault ? '&vault=1' : ''}`)
  }
  const drop = make ? {} : {
    onDragOver: (e) => { e.preventDefault(); setOver(true) },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false) },
    onDrop: (e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) onFile(f) },
  }
  const glow = result || before || sample?.after || sample?.src

  return (
    <div className="min-w-0">
      <div className="st-stage" data-drop={over || undefined} data-shows={shows} {...drop}>
        {glow && <img src={glow} alt="" aria-hidden className="st-glow" />}

        <div className="st-room">
          {shows === 'result' && (before
            ? <Compare before={before} after={result} alt={job.prompt || 'The finished picture'} />
            : <Result on={result} how="scan"><img src={result} alt={job.prompt || 'The finished picture'} /></Result>)}

          {shows === 'work' && (before
            ? <><img src={before} alt="Your photo" /><span aria-hidden className="st-scan" /></>
            : <div className="grid h-full w-full place-items-center p-6 pb-24 sm:p-12 sm:pb-24" style={{ containerType: 'size' }}>
                <span aria-hidden className="st-fit" style={{ '--ratio': frame }}><span className="st-frame"><span className="st-scan" /></span></span>
              </div>)}

          {(shows === 'photo' || (shows === 'error' && before)) && (
            <Result on={before} how="focus"><img src={before} alt="Your photo" /></Result>
          )}

          {(shows === 'idle' || (shows === 'error' && !before)) && (
            sample?.before ? <Compare key={sample.after} cover {...sample} />
              : sample?.src ? <Result on={sample.src} how="focus"><img src={sample.src} alt={sample.alt} data-cover /></Result>
              : (
                <div className="flex flex-col items-center gap-3 px-6 pb-16 text-center">
                  <span className="grid h-16 w-16 place-items-center rounded-3xl bg-accent/15 text-3xl text-accent" aria-hidden><PictureOutlined /></span>
                  <p className="text-xl font-semibold tracking-tight">Drop a photo here</p>
                  <p className="text-sm text-ink-2">JPG, PNG or WebP, up to 8 MB</p>
                </div>
              )
          )}
        </div>

        {camera && (
          <div className="st-over mo-unfold">
            <CameraCapture start accentColor="rgb(var(--accent-c))" onSnap={setSource} onClose={() => setCamera(false)} />
          </div>
        )}

        {shows === 'error' && (
          <div className="st-over" role="alert">
            <div className="mo-nudge st-panel !bg-surface-1 p-5 text-center sm:p-6">
              <p className="text-lg font-semibold tracking-tight">{refused ? 'Gemini declined this photo' : 'That did not work'}</p>
              <p className="mx-auto mt-2 max-w-[44ch] break-words text-sm leading-relaxed text-ink-2">
                {refused ? 'The cloud model turns down some photos of people. My own graphics card has no such filter and takes about 30 seconds.' : error}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button variant="primary" className="min-h-[44px] !px-5 font-semibold" icon={<ReloadOutlined />} onClick={() => onRetry(refused ? 'local' : undefined)}>
                  {refused ? 'Use my graphics card' : 'Try again'}
                </Button>
                {refused && <Button className="min-h-[44px]" onClick={() => onRetry()}>Try the cloud again</Button>}
                {before && <Button className="min-h-[44px]" onClick={back}>Back to the photo</Button>}
              </div>
              {refused && <PcOff source="picture" className="mt-3" />}
            </div>
          </div>
        )}

        {shows === 'idle' && !make && !camera && (
          <div data-theme="dark" className="st-bar glass-surface">
            <PickPhoto onFile={onFile}><Button variant="primary" className="min-h-[44px] !px-5 font-semibold" icon={<PictureOutlined />}>Choose a photo</Button></PickPhoto>
            <Button variant="subtle" className="st-link" icon={<CameraOutlined />} onClick={() => setCamera(true)}>Camera</Button>
            <span className="ml-auto hidden pr-2 text-sm text-ink-2 xl:block">or drop one here</span>
          </div>
        )}

        {shows === 'photo' && !camera && (
          <div data-theme="dark" className="st-bar glass-surface">
            <Button variant="subtle" className="st-tool" icon={<RotateLeftOutlined />} title="Turn left" aria-label="Turn left" onClick={() => turn('rotate-left')} />
            <Button variant="subtle" className="st-tool" icon={<RotateRightOutlined />} title="Turn right" aria-label="Turn right" onClick={() => turn('rotate-right')} />
            <Button variant="subtle" className="st-tool" icon={<SwapOutlined />} title="Mirror" aria-label="Mirror" onClick={() => turn('mirror')} />
            <span className="flex-1" />
            <PickPhoto onFile={onFile}><Button variant="subtle" className="st-link">Replace</Button></PickPhoto>
            <Button variant="subtle" className="st-tool" icon={<CloseOutlined />} title="Remove the photo" aria-label="Remove the photo" onClick={clear} />
          </div>
        )}

        {shows === 'work' && (
          <div data-theme="dark" className="st-bar glass-surface min-h-[56px] !px-4 text-sm" aria-live="polite">
            {job && job.engine !== 'cloud'
              ? <WorkerWait inline source="picture" working={job.status === 'processing'} sign={job.logs?.length} />
              : <span className="font-medium">{job?.status === 'queued' ? 'In line' : 'Sending'}</span>}
          </div>
        )}

        {shows === 'result' && (
          <div data-theme="dark" className="st-bar glass-surface">
            <Button variant="primary" className="min-h-[44px] !px-4 font-semibold sm:!px-5" icon={<DownloadOutlined />} onClick={download}>Download</Button>
            <Button variant="subtle" className="st-link" onClick={animate}>Animate</Button>
            <span className="flex-1" />
            {source && <Button variant="subtle" className="st-tool" icon={<UndoOutlined />} title="Back to the photo" aria-label="Back to the photo" onClick={back} />}
            <Button variant="subtle" className="st-tool" icon={<CloseOutlined />} title="Start over" aria-label="Start over" onClick={clear} />
          </div>
        )}
      </div>

      {job?.imageId && job.engine !== 'cloud' && ['work', 'result', 'error'].includes(shows) && <OrderLog className="mt-5" queue="image" job={job.imageId} state={job.status} />}
      {shows === 'work' && <Progress job={job} status={job?.status} openLog={openLog} />}
      {shows === 'idle' && sample?.by && <p className="st-note mt-3">A real result from {sample.by}.</p>}
    </div>
  )
}

/** Pictures made here before: choosing one brings its words. The keys are the
 *  places, not the pictures, so the focus stays when two of them change places. */
export function Made({ items, value, onPick }) {
  return (
    <Arrive>
      <div className="st-made mt-4">
        {items.map((m, i) => (
          <Button key={i} variant="subtle" aria-pressed={value === undefined ? undefined : value === m.id} aria-label={`Start from ${m.name}`} title={m.name} onClick={(e) => onPick(m, e.currentTarget)}>
            <img src={`/cards/image/${m.id}-s.webp`} alt="" width="280" height="160" />
          </Button>
        ))}
      </div>
    </Arrive>
  )
}
