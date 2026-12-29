import { Button } from '../components/ui'
import { DownloadOutlined, LinkOutlined } from '@ant-design/icons'
import JobDetailPage from '../components/JobDetailPage'
import { getLipsyncStatus } from '../api/ai'
import { notice } from '../lib/notice'
import saveVideo from '../components/aiVideo/saveVideo'

function LipsyncOutput({ job }) {
  if (!job?.outputUrl) return null
  return (
    <div className="glass-surface rounded-card overflow-hidden">
      <video src={job.outputUrl} controls playsInline className="w-full max-h-[70vh] object-contain bg-bg" />
      <div className="p-4 space-y-3">
        {job.prompt && <p className="text-ink-2 text-sm leading-relaxed">{job.prompt}</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button size="large" className="!min-h-[44px]" icon={<DownloadOutlined />}
            onClick={() => saveVideo(job.outputUrl, `${job.jobId || 'lipsync'}.mp4`).catch((e) => notice.error(e.message))}>Save MP4</Button>
          <a href={job.outputUrl} target="_blank" rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[11px] text-ink-3 hover:text-accent transition-colors break-all">
            <LinkOutlined /><span className="truncate max-w-[300px]" title={job.outputUrl}>{job.outputUrl}</span>
          </a>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {job.model && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {job.model}
            </span>
          )}
          {job.durationMs && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {(job.durationMs / 1000).toFixed(1)}s
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function LipsyncDetail() {
  return <JobDetailPage
    lane="lipsync"
    title="Lip Sync Studio"
    accentClass="text-ink-1"
    backTo="/ai/video/lipsync"
    getStatus={getLipsyncStatus}
    idKey="jobId"
    renderOutput={(job) => <LipsyncOutput job={job} />}
  />
}
