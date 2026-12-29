import { getAudioStatus } from '../api/ai'
import { saveAudio, stemsOf } from '../components/audio/AudioLibrary'
import SoundDeck from '../components/audio/SoundDeck'
import JobDetailPage from '../components/JobDetailPage'
import '../components/studio/studio.css'
import { Button } from '../components/ui'
import { kindOf } from '../data/audioStudio'

// Writing down and splitting a song end without an outputUrl: their result is
// the text, or one file per track.
function AudioOutput({ job }) {
  const words = typeof job?.transcript === 'string' ? job.transcript : undefined
  const stems = words === undefined ? stemsOf(job) : null
  if (words === undefined && !stems && !job?.outputUrl) return null
  const listens = words !== undefined || !!stems
  return (
    <div className="studio">
      <SoundDeck text={listens ? undefined : job.prompt} result={job.outputUrl} transcript={words} stems={stems} source={job.sourceUrl}
        by={[`Made with ${kindOf(job.kind).by || job.model}`, job.duration && `${job.duration} seconds`].filter(Boolean).join(', ')}
        onSave={(url, track) => saveAudio(url, [job.jobId || 'audio', track].filter(Boolean).join('-'))} />
      {!listens && <Button variant="subtle" className="st-link -ml-3 mt-1" href={job.outputUrl} target="_blank" rel="noreferrer">Open the file</Button>}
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
