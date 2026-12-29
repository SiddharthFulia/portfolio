import { CopyOutlined } from '@ant-design/icons'
import { Button } from '../components/ui'
import JobDetailPage from '../components/JobDetailPage'
import { Film } from '../components/aiVideo/JobParts'
import { getJobStatus } from '../api/ai'
import { workerForProvider } from '../lib/workerStatus'
import { notice } from '../lib/notice'

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'
const resolveVideoUrl = (url) => (url?.startsWith('http') ? url : `${BE_URL}${url}`)
const STUDIO = { zsky: 'ZSky', optimized: 'Studio Turbo', local: 'Studio Max', worker: 'GPU Worker' }

function VideoOutput({ job }) {
  if (!job?.videoUrl) return null
  const copyCaption = () => navigator.clipboard.writeText(job.caption)
    .then(() => notice.success('Copied'), () => notice.error('Copy was blocked by the browser'))
  return (
    <Film url={resolveVideoUrl(job.videoUrl)} name={`${job.videoId || 'ai-video'}.mp4`} caption={job.caption}
      facts={[['Made with', STUDIO[job.provider] || job.provider], ['Model', job.model], ['Shape', job.aspectRatio], ['Length', job.duration && `${job.duration} seconds`]]}>
      {job.caption && <Button size="large" icon={<CopyOutlined />} onClick={copyCaption}>Copy caption</Button>}
    </Film>
  )
}

export default function AIVideoDetail() {
  return <JobDetailPage
    lane="video"
    title="AI Video"
    backTo="/ai/video"
    getStatus={getJobStatus}
    idKey="videoId"
    workerOf={(job) => workerForProvider(job.provider)}
    renderOutput={(job) => <VideoOutput job={job} />}
  />
}
