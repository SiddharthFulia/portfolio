import { useEffect } from 'react'
import { Summarizer } from '../components/aitools'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import StudioHeader from '../components/redesign/studio/StudioHeader'

// Lightweight standalone wrapper for the Summarizer tool. Lives in the
// Play menu as a quick utility (paste text → short summary, no auth, no
// queue). Used to be a tab inside the old AIStudio page; that page is
// being sunset and its useful pieces consolidated elsewhere.
export default function SummarizerPage() {
  useEffect(() => { document.title = 'Summarizer · Sid' }, [])
  return (
    <div className="relative min-h-screen bg-bg text-ink-1 pt-20 sm:pt-24 pb-16 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative max-w-3xl mx-auto">
        <StudioHeader
          className="mb-6"
          path="~/summarizer · no queue, no auth"
          title="Long read in, *tight summary* out"
          intro="Paste any long article, conversation, or notes — get a short, faithful summary back in seconds."
        />
        <Summarizer />
      </div>
    </div>
  )
}
