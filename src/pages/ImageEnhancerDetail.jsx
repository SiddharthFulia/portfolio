import { Button } from '../components/ui'
import { DownloadOutlined, LinkOutlined } from '@ant-design/icons'
import JobDetailPage from '../components/JobDetailPage'
import { getImageStatus } from '../api/ai'
import { saveFile } from '../lib/saveFile'

function ImageOutput({ job }) {
  if (!job?.outputUrl) return null
  return (
    <div className="glass-surface rounded-card overflow-hidden">
      <img src={job.outputUrl} alt={job.prompt || 'output'} className="w-full max-h-[70vh] object-contain bg-bg" />
      <div className="p-4 space-y-3">
        {job.prompt && <p className="text-ink-2 text-sm leading-relaxed">{job.prompt}</p>}
        {job.sourceUrl && (
          <div className="text-[10px] text-ink-3">
            Source: <a href={job.sourceUrl} target="_blank" rel="noreferrer" className="hover:text-accent break-all">{job.sourceUrl.slice(0, 80)}…</a>
          </div>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button onClick={() => saveFile(job.outputUrl, `${job.imageId || 'enhanced'}.png`)}
            icon={<DownloadOutlined />}>Save PNG</Button>
          <a href={job.outputUrl} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] text-ink-3 hover:text-accent transition-colors break-all">
            <LinkOutlined /><span className="truncate max-w-[300px]" title={job.outputUrl}>{job.outputUrl}</span>
          </a>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {job.engine && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {job.engine}
            </span>
          )}
          {job.workflow && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {job.workflow}
            </span>
          )}
        </div>
      </div>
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
