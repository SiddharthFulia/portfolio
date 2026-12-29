import { CopyOutlined, DownloadOutlined } from '@ant-design/icons'
import { getImageStatus } from '../api/ai'
import { copyText } from '../components/audio/SoundDeck'
import JobDetailPage from '../components/JobDetailPage'
import { Result } from '../components/redesign/motion'
import Compare from '../components/studio/Compare'
import '../components/studio/studio.css'
import { Button } from '../components/ui'
import { ATELIER_WORKFLOWS, PRESETS } from '../data/imageStudio'
import { saveFile } from '../lib/saveFile'

// "Made with Flux Dev on my graphics card, 1344 × 768, 28 steps, 44 seconds"
const facts = (job) => {
  const flow = ATELIER_WORKFLOWS.find((w) => w.id === job.workflow)
  const model = flow?.label || job.workflow || PRESETS.find((p) => p.id === job.presetId)?.name
  const took = job.startedAt && job.completedAt ? Math.round((new Date(job.completedAt) - new Date(job.startedAt)) / 1000) : 0
  return [
    `Made ${model ? `with ${model} ` : ''}${job.engine === 'cloud' ? 'in the cloud' : 'on my graphics card'}`,
    job.width && job.height && `${job.width} × ${job.height}`,
    job.steps && `${job.steps} steps`,
    took > 0 && `${took} ${took === 1 ? 'second' : 'seconds'}`,
  ].filter(Boolean).join(', ')
}

function ImageOutput({ job }) {
  if (!job?.outputUrl) return null
  const alt = job.prompt || 'The finished picture'
  return (
    <div className="studio">
      <div className="st-stage" data-shows="result">
        <img src={job.outputUrl} alt="" aria-hidden className="st-glow" />
        <div className="st-room">
          {job.sourceUrl
            ? <Compare before={job.sourceUrl} after={job.outputUrl} alt={alt} />
            : <Result on={job.outputUrl} how="scan"><img src={job.outputUrl} alt={alt} /></Result>}
        </div>
        <div data-theme="dark" className="st-bar glass-surface">
          <Button variant="primary" className="min-h-[44px] !px-4 font-semibold sm:!px-5" icon={<DownloadOutlined />}
            onClick={() => saveFile(job.outputUrl, `${job.imageId || 'enhanced'}.png`)}>Download</Button>
          <Button variant="subtle" className="st-link" href={job.outputUrl} target="_blank" rel="noreferrer">Full size</Button>
          {job.sourceUrl && <Button variant="subtle" className="st-link" href={job.sourceUrl} target="_blank" rel="noreferrer">Original</Button>}
        </div>
      </div>
      {job.prompt && (
        <div className="mt-6 flex items-start justify-between gap-4 sm:mt-8">
          <p className="max-w-[62ch] whitespace-pre-wrap text-lg leading-relaxed text-ink-1 [overflow-wrap:anywhere]">{job.prompt}</p>
          <Button variant="subtle" className="st-tool shrink-0" icon={<CopyOutlined />} title="Copy the words" aria-label="Copy the words" onClick={() => copyText(job.prompt)} />
        </div>
      )}
      <p className="st-note mt-3">{facts(job)}</p>
    </div>
  )
}

export default function ImageEnhancerDetail() {
  return <JobDetailPage
    lane="image"
    title="Image Studio"
    accentClass="text-ink-1"
    backTo="/ai/image"
    getStatus={getImageStatus}
    idKey="imageId"
    workerOf={(job) => (job.engine === 'cloud' ? null : 'local')}
    renderOutput={(job) => <ImageOutput job={job} />}
  />
}
