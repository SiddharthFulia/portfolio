// /ai/vision/sentinel — live video decode + detection on the home RTX 5090.
//
// Three lanes: Upload (public — chunked video upload, GPU annotates it
// back live), Live camera (Vault — WebCodecs upstream, boxes overlay the
// local preview in real time) and Recordings (replayable history).
// The BE is a pure relay; all model work happens on the worker
// (sentinel/CONTRACT.md is the source of truth for every shape here).

import { useCallback, useEffect, useState } from 'react'
import useQueryState from '../hooks/useQueryState'
import { useVault } from '../contexts/VaultContext'
import { notice } from '../lib/notice'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import useWorkerStatus from '../hooks/useWorkerStatus'
import { pushWorkerStatus } from '../lib/workerStatus'
import PresetPicker, { CustomObjects } from '../components/sentinel/PresetPicker'
import UploadTab from '../components/sentinel/UploadTab'
import LiveTab from '../components/sentinel/LiveTab'
import RecordingsTab from '../components/sentinel/RecordingsTab'
import LiveStats from '../components/sentinel/LiveStats'
import FaceEnrollment from '../components/sentinel/FaceEnrollment'
import useSentinelFeed from '../components/sentinel/useSentinelFeed'
import { listFaces } from '../components/sentinel/api'
import { DEFAULT_DETECT, DEFAULT_BUDGET_MS, DEFAULT_CUSTOM } from '../components/sentinel/constants'

const TABS = [
  { key: 'upload', label: 'Upload', hue: 'var(--accent)', blurb: 'Give it a video. It counts people and spots fire.' },
  { key: 'live', label: 'Live camera', hue: 'var(--rose)', blurb: 'The same eyes on your camera, about two seconds behind.' },
  { key: 'recordings', label: 'Recordings', hue: 'var(--cat-sim)', blurb: 'Every run, kept with its boxes and its alerts.' },
]

export default function Sentinel() {
  const { isUnlocked } = useVault()
  const [tab, setTab] = useQueryState('tab', 'upload', { allowed: ['upload', 'live', 'recordings'] })

  const [preset, setPreset] = useState('auto')
  const [budgetMs, setBudgetMs] = useState(DEFAULT_BUDGET_MS)
  const [detect, setDetect] = useState(DEFAULT_DETECT)
  const [custom, setCustom] = useState(DEFAULT_CUSTOM)

  const workerOnline = useWorkerStatus('sentinel').status === 'online'
  const [sessionActive, setSessionActive] = useState(false)
  const [faces, setFaces] = useState([])

  const feed = useSentinelFeed()

  // The shared poll is the baseline; worker_status events (pushed up from
  // whichever tab holds an open socket) override it instantly.
  const onWorkerStatus = useCallback((online) => pushWorkerStatus('sentinel', online), [])

  const reloadFaces = useCallback(async () => {
    try {
      setFaces(await listFaces())
    } catch (e) {
      // 401 after a vault token expiry is normal — only shout on real errors.
      if (e?.status !== 401 && e?.status !== 403) notice.error(e.message || 'Could not load enrolled faces')
      setFaces([])
    }
  }, [])

  useEffect(() => {
    if (isUnlocked) reloadFaces()
    else {
      setFaces([])
      // Locking the vault mid-visit also drops the faces toggle — the BE
      // would force it off at start anyway (contract §3).
      setDetect(d => (d.faces ? { ...d, faces: false } : d))
    }
  }, [isUnlocked, reloadFaces])

  const session = {
    preset, budgetMs, detect, custom, faces, workerOnline, feed, onWorkerStatus,
    onSessionActive: setSessionActive,
    settings: (locked) => (
      <PresetPicker preset={preset} onPreset={setPreset} budgetMs={budgetMs} onBudgetMs={setBudgetMs} detect={detect} onDetect={setDetect} locked={locked} />
    ),
    stats: (done) => <LiveStats feed={feed} chosenPreset={preset} done={done} />,
  }

  return (
    <div className='relative min-h-screen overflow-clip bg-bg pb-24 page-top text-ink-1'>
      <AmbientBackdrop hues={['var(--cat-ai)', 'var(--accent)']} />
      <div className='sight-font relative mx-auto max-w-container px-5 sm:px-6'>
        <header>
          <SplitHeading as='h1' animateOnMount text='It never *looks away*'
            className='text-[clamp(2.4rem,4.6vw,3.75rem)] font-extrabold leading-[1.02] tracking-tight' />
          <div className='mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
            <CategoryRail kind='tabs' label='Sentinel' panelId='sentinel-tab' marks={false} options={TABS} value={tab} onChange={setTab} className='min-w-0' />
            <p className='text-[16px] leading-snug text-ink-2'>{TABS.find((t) => t.key === tab).blurb}</p>
          </div>
        </header>

        <div id='sentinel-tab' role='tabpanel' aria-label={TABS.find((t) => t.key === tab).label} className='mt-5 space-y-4 lg:space-y-5'>
          {tab === 'upload' && <UploadTab {...session} />}
          {tab === 'live' && <LiveTab {...session} />}
          {tab === 'recordings' && <RecordingsTab />}

          {tab !== 'recordings' && !sessionActive && <CustomObjects preset={preset} custom={custom} onCustom={setCustom} />}
          {tab !== 'recordings' && isUnlocked && <FaceEnrollment faces={faces} onChanged={reloadFaces} />}
        </div>
      </div>
    </div>
  )
}
