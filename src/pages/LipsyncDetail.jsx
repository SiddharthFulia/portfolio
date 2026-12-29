import JobDetailPage from '../components/JobDetailPage'
import { Film } from '../components/aiVideo/JobParts'
import { getLipsyncStatus } from '../api/ai'

function LipsyncOutput({ job }) {
  if (!job?.outputUrl) return null
  return (
    <Film url={job.outputUrl} name={`${job.jobId || 'lipsync'}.mp4`} loop={false}
      facts={[['Model', job.model], ['Length', job.durationMs && `${(job.durationMs / 1000).toFixed(1)} seconds`]]} />
  )
}

export default function LipsyncDetail() {
  return <JobDetailPage
    lane="lipsync"
    title="Lip Sync Studio"
    backTo="/ai/video/lipsync"
    getStatus={getLipsyncStatus}
    idKey="jobId"
    renderOutput={(job) => <LipsyncOutput job={job} />}
  />
}
