import { Button } from '../components/ui'
import { DownloadOutlined, LinkOutlined } from '@ant-design/icons'
import JobDetailPage from '../components/JobDetailPage'
import { getJobStatus } from '../api/ai'
import { workerForProvider } from '../lib/workerStatus'
import { notice } from '../lib/notice'
import saveVideo from '../components/aiVideo/saveVideo'

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'
const resolveVideoUrl = (url) => (url?.startsWith('http') ? url : `${BE_URL}${url}`)

function VideoOutput({ job }) {
  if (!job?.videoUrl) return null
  const url = resolveVideoUrl(job.videoUrl)
  return (
    <div className="glass-surface rounded-card overflow-hidden">
      <video src={url} controls playsInline loop className="w-full max-h-[70vh] object-contain bg-bg" />
      <div className="p-4 space-y-3">
        {job.prompt && <p className="text-ink-2 text-sm leading-relaxed">{job.prompt}</p>}
        {job.caption && (
          <p className="text-ink-3 text-xs italic border-l-2 border-line-strong pl-3 whitespace-pre-line">{job.caption}</p>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button size="large" className="!min-h-[44px]" icon={<DownloadOutlined />}
            onClick={() => saveVideo(url, `${job.videoId || 'ai-video'}.mp4`).catch((e) => notice.error(e.message))}>Save MP4</Button>
          <a href={url} target="_blank" rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[11px] text-ink-3 hover:text-accent transition-colors break-all">
            <LinkOutlined /><span className="truncate max-w-[300px]" title={url}>{url}</span>
          </a>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {job.provider && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {job.provider}
            </span>
          )}
          {job.model && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {job.model}
            </span>
          )}
          {job.aspectRatio && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {job.aspectRatio}
            </span>
          )}
          {job.duration && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border border-line-strong bg-surface-2 text-ink-2">
              {job.duration}s
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AIVideoDetail() {
  return <JobDetailPage
    lane="video"
    title="AI Video"
    accentClass="text-ink-1"
    backTo="/ai/video"
    getStatus={getJobStatus}
    idKey="videoId"
    workerOf={(job) => workerForProvider(job.provider)}
    renderOutput={(job) => <VideoOutput job={job} />}
  />
}
