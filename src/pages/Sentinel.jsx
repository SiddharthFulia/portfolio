// /sentinel — live video decode + detection on the home RTX 5090.
//
// Three lanes: Upload (public — chunked video upload, GPU annotates it
// back live), Live camera (Vault — WebCodecs upstream, boxes overlay the
// local preview in real time) and Recordings (replayable history).
// The BE is a pure relay; all model work happens on the worker
// (sentinel/CONTRACT.md is the source of truth for every shape here).

import { useCallback, useEffect, useState } from 'react'
import { Segmented } from 'antd'
import { UploadOutlined, VideoCameraOutlined, HistoryOutlined } from '@ant-design/icons'
import useQueryState from '../hooks/useQueryState'
import { useVault } from '../contexts/VaultContext'
import { notice } from '../lib/notice'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import WorkerStatusPill from '../components/sentinel/WorkerStatusPill'
import PresetPicker from '../components/sentinel/PresetPicker'
import UploadTab from '../components/sentinel/UploadTab'
import LiveTab from '../components/sentinel/LiveTab'
import RecordingsTab from '../components/sentinel/RecordingsTab'
import LiveStats from '../components/sentinel/LiveStats'
import FaceEnrollment from '../components/sentinel/FaceEnrollment'
import useSentinelFeed from '../components/sentinel/useSentinelFeed'
import { fetchWorkerStatus, listFaces } from '../components/sentinel/api'
import { DEFAULT_DETECT, DEFAULT_BUDGET_MS, DEFAULT_CUSTOM } from '../components/sentinel/constants'

export default function Sentinel() {
  const { isUnlocked } = useVault()
  const [tab, setTab] = useQueryState('tab', 'upload', { allowed: ['upload', 'live', 'recordings'] })

  const [preset, setPreset] = useState('auto')
  const [budgetMs, setBudgetMs] = useState(DEFAULT_BUDGET_MS)
  const [detect, setDetect] = useState(DEFAULT_DETECT)
  const [custom, setCustom] = useState(DEFAULT_CUSTOM)

  // null until the first /status answer so the pill can show "checking"
  // instead of flashing offline on load.
  const [workerOnline, setWorkerOnline] = useState(null)
  const [sessionActive, setSessionActive] = useState(false)
  const [faces, setFaces] = useState([])

  const feed = useSentinelFeed()

  useEffect(() => { document.title = 'Sentinel · Sid' }, [])

  // REST poll is the baseline; worker_status WS events (pushed up from
  // whichever tab holds an open socket) override it instantly.
  useEffect(() => {
    let alive = true
    const poll = async () => {
      try {
        const res = await fetchWorkerStatus()
        if (alive) setWorkerOnline(!!res?.workerOnline)
      } catch {
        if (alive) setWorkerOnline(false)
      }
    }
    poll()
    const id = setInterval(poll, 15000)
    return () => { alive = false; clearInterval(id) }
  }, [])

  const onWorkerStatus = useCallback((online) => setWorkerOnline(online), [])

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

  const showsSession = tab === 'upload' || tab === 'live'

  return (
    <section className='relative min-h-screen bg-bg text-ink-1 pt-24 sm:pt-32 pb-16 px-4 sm:px-6 overflow-hidden'>
      <AmbientBackdrop hues={['var(--cat-ai)', 'var(--accent)']} />
      <div className='relative max-w-5xl mx-auto space-y-6'>
        <header>
          <p className='eyebrow font-mono'>~/sentinel</p>
          <div className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-2'>
            <h1 className='text-h1 font-extrabold tracking-tight bg-gradient-to-r from-amber-300 via-rose-400 to-fuchsia-400 bg-clip-text text-transparent'>
              Sentinel
            </h1>
            <WorkerStatusPill online={workerOnline} />
          </div>
          <p className='mt-3 text-sm text-ink-2 max-w-2xl'>
            Live video decode + detection on my RTX 5090 — people tracking, face recognition, fire alerts.
            Upload a clip or go live; every run becomes a synced, replayable recording.
          </p>
        </header>

        <Segmented
          block
          size='large'
          value={tab}
          onChange={setTab}
          options={[
            { value: 'upload', label: <span className='inline-flex items-center gap-1.5'><UploadOutlined /> Upload</span> },
            { value: 'live', label: <span className='inline-flex items-center gap-1.5'><VideoCameraOutlined /> Live camera</span> },
            { value: 'recordings', label: <span className='inline-flex items-center gap-1.5'><HistoryOutlined /> Recordings</span> },
          ]}
        />

        {showsSession && (
          <PresetPicker
            preset={preset}
            onPreset={setPreset}
            budgetMs={budgetMs}
            onBudgetMs={setBudgetMs}
            detect={detect}
            onDetect={setDetect}
            custom={custom}
            onCustom={setCustom}
            locked={sessionActive}
          />
        )}

        {tab === 'upload' && (
          <UploadTab
            preset={preset}
            budgetMs={budgetMs}
            detect={detect}
            custom={custom}
            faces={faces}
            workerOnline={!!workerOnline}
            feed={feed}
            onSessionActive={setSessionActive}
            onWorkerStatus={onWorkerStatus}
          />
        )}

        {tab === 'live' && (
          <LiveTab
            preset={preset}
            budgetMs={budgetMs}
            detect={detect}
            custom={custom}
            faces={faces}
            workerOnline={!!workerOnline}
            feed={feed}
            onSessionActive={setSessionActive}
            onWorkerStatus={onWorkerStatus}
          />
        )}

        {tab === 'recordings' && <RecordingsTab />}

        {showsSession && <LiveStats feed={feed} chosenPreset={preset} />}

        {showsSession && isUnlocked && (
          <FaceEnrollment faces={faces} onChanged={reloadFaces} />
        )}
      </div>
    </section>
  )
}
