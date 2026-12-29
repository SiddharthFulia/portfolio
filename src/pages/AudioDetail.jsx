import { Button } from '../components/ui'
import { DownloadOutlined, LinkOutlined, CopyOutlined, CustomerServiceOutlined, SoundOutlined, AudioOutlined } from '@ant-design/icons'
import JobDetailPage from '../components/JobDetailPage'
import { getAudioStatus } from '../api/ai'
import { saveFile } from '../lib/saveFile'
import { notice } from '../lib/notice'
import Wave from '../components/redesign/motion/Wave'

const extOf = (url) => url.split('?')[0].match(/\.(\w{2,4})$/)?.[1] || 'wav'

// Speech → text and stem jobs finish without an outputUrl: their result is
// the transcript, or one file per stem.
function TextOutput({ title, text }) {
  const copy = () => navigator.clipboard.writeText(text)
    .then(() => notice.success('Copied'), () => notice.error('Could not copy — select the text and copy it by hand'))
  return (
    <div className="glass-surface rounded-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink-2">{title}</span>
        <Button onClick={copy} icon={<CopyOutlined />}>Copy</Button>
      </div>
      <p className="max-h-96 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-ink-1">{text}</p>
    </div>
  )
}

function StemsOutput({ job }) {
  const { lyrics, ...files } = job.stems
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(files).map(([name, url]) => typeof url === 'string' && (
          <div key={name} className="glass-surface min-w-0 rounded-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold capitalize text-ink-2">{name}</span>
              <Button onClick={() => saveFile(url, `${job.jobId}-${name}.${extOf(url)}`)} icon={<DownloadOutlined />}>Save</Button>
            </div>
            <Wave src={url} className="h-10"><audio src={url} controls className="w-full" /></Wave>
          </div>
        ))}
      </div>
      {lyrics && <TextOutput title="Lyrics" text={lyrics} />}
    </div>
  )
}

function AudioOutput({ job }) {
  if (typeof job?.transcript === 'string') return <TextOutput title="Transcript" text={job.transcript || '(no speech found)'} />
  if (job?.stems && typeof job.stems === 'object') return <StemsOutput job={job} />
  if (!job?.outputUrl) return null
  const kindIcon = job.kind === 'music'
    ? <CustomerServiceOutlined />
    : job.kind === 'sfx'
    ? <SoundOutlined />
    : job.kind === 'tts'
    ? <AudioOutlined />
    : <CustomerServiceOutlined />
  return (
    <div className="glass-surface rounded-card overflow-hidden p-4 space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-xl text-ink-2">{kindIcon}</span>
        <span className="text-[10px] uppercase tracking-wider text-ink-3 font-mono">{job.model}</span>
        {job.duration && <span className="text-[10px] text-ink-3 ml-auto">{job.duration}s</span>}
      </div>
      <Wave src={job.outputUrl} className="h-14"><audio src={job.outputUrl} controls className="w-full" /></Wave>
      {job.prompt && <p className="text-ink-2 text-sm leading-relaxed">{job.prompt}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button onClick={() => saveFile(job.outputUrl, `${job.jobId || 'audio'}.${extOf(job.outputUrl)}`)}
          icon={<DownloadOutlined />}>Download</Button>
        <a href={job.outputUrl} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] text-ink-3 hover:text-accent transition-colors break-all">
          <LinkOutlined /><span className="truncate max-w-[300px]" title={job.outputUrl}>{job.outputUrl}</span>
        </a>
      </div>
    </div>
  )
}

export default function AudioDetail() {
  return <JobDetailPage
    lane="audio"
    title="Audio Studio"
    accentClass="text-ink-1"
    backTo="/ai/audio"
    getStatus={getAudioStatus}
    idKey="jobId"
    renderOutput={(job) => <AudioOutput job={job} />}
  />
}
