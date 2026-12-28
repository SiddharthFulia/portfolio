import { Summarizer } from '../components/aitools'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import StudioHeader from '../components/redesign/studio/StudioHeader'

// Lightweight wrapper for the Summarizer tool (paste text → short summary,
// no auth, no queue). Second tool of the Chat studio.
export default function SummarizerPage() {
  return (
    <div className="relative min-h-screen bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative max-w-3xl mx-auto">
        <StudioHeader
          className="mb-6"
          path="~/ai/summarize · no queue, no auth"
          title="Long read in, *tight summary* out"
          intro="Paste any long article, conversation, or notes — get a short, faithful summary back in seconds."
        />
        <Summarizer />
      </div>
    </div>
  )
}
