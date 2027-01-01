import { Suspense, lazy, useState, useEffect, useRef, useMemo } from 'react'
import { InputNumber, Select, Tabs } from 'antd'
import { ReloadOutlined, DatabaseOutlined, FolderOpenOutlined, CloudServerOutlined, ApiOutlined, DashboardOutlined, BarChartOutlined, ThunderboltOutlined, RobotOutlined, TeamOutlined, TrophyOutlined, IdcardOutlined, PlayCircleOutlined, HddOutlined, ExperimentOutlined, BranchesOutlined, UnorderedListOutlined } from '@ant-design/icons'
import VaultGate from '../components/VaultGate'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import { Bone, Button } from '../components/ui'
import DbExplorer from '../components/settings/DbExplorer'
import KeepAliveTab from '../components/settings/KeepAliveTab'
import RoomsTab from '../components/settings/RoomsTab'
import AgentsTab from '../components/settings/AgentsTab'
import ScoreboardsTab from '../components/settings/ScoreboardsTab'
import PlayersTab from '../components/settings/PlayersTab'
import GamesTab from '../components/settings/GamesTab'
import QueuesLine from '../components/settings/queues/QueuesLine'
import { DatabasePanel, ServerPanel, WorkersPanel } from '../components/settings/Overview'
import StorageTab from '../components/settings/StorageTab'
import CloudinaryTab from '../components/settings/CloudinaryTab'
import VisualizeTab, { VISUALIZE_MIN_MS } from '../components/settings/VisualizeTab'
import ApisTab from '../components/settings/ApisTab'
import {
  adminServerStats, adminDbStats, adminDiskStats, adminWorkers,
} from '../api/ai'
import useQueryState from '../hooks/useQueryState'
import { useVault } from '../contexts/VaultContext'
import { followText } from '../components/effects/follow-text'

const AlgorithmsTab = lazy(() => import('../components/settings/AlgorithmsTab'))
const ServerTab = lazy(() => import('../components/settings/ServerTab'))
const QueuesTab = lazy(() => import('../components/settings/QueuesTab'))
const MlTab = lazy(() => import('../components/settings/MlTab')) // brings the models' names and a live line: only whoever opens it pays for it

// /settings — Vault-gated admin dashboard. Intentionally NOT in the public
// nav; only the password-holder navigates here directly. Mirrors the
// Deepfake.jsx pattern: outer VaultGate wraps an inner component that
// runs the actual UI once the JWT is in localStorage.

const DEFAULT_POLL_MS = 2000
const MIN_POLL_MS     = 100
const POLL_STORAGE_KEY = 'sid-settings-poll-ms'

const withIcon = (Icon, label) => <span className="inline-flex items-center gap-2"><Icon aria-hidden />{label}</span>
const TABS = [
  { key: 'overview', label: withIcon(DashboardOutlined, 'Overview') },
  { key: 'storage', label: withIcon(FolderOpenOutlined, 'Storage') },
  { key: 'server', label: withIcon(HddOutlined, 'Server') },
  { key: 'queues', label: withIcon(UnorderedListOutlined, 'Queues') },
  { key: 'visualize', label: withIcon(BarChartOutlined, 'Visualize') },
  { key: 'database', label: withIcon(DatabaseOutlined, 'Database') },
  { key: 'apis', label: withIcon(ApiOutlined, 'APIs') },
  { key: 'cloudinary', label: withIcon(CloudServerOutlined, 'Cloudinary') },
  { key: 'keepalive', label: withIcon(ThunderboltOutlined, 'Keep-alive') },
  { key: 'agents', label: withIcon(RobotOutlined, 'Agents') },
  { key: 'scoreboards', label: withIcon(TrophyOutlined, 'Scoreboards') },
  { key: 'rooms', label: withIcon(TeamOutlined, 'Rooms') },
  { key: 'players', label: withIcon(IdcardOutlined, 'Players') },
  { key: 'games', label: withIcon(PlayCircleOutlined, 'Games') },
  { key: 'algorithms', label: withIcon(BranchesOutlined, 'Algorithms') },
  { key: 'ml', label: withIcon(ExperimentOutlined, 'Machine learning') },
]

function SettingsInner() {
  // ?tab= mirrors the active Tabs key so refreshing or sharing the URL
  // preserves which pane the user was viewing. Defaults to 'overview',
  // which is omitted from the URL so /settings stays clean.
  const [tab, setTab] = useQueryState('tab', 'overview', { allowed: TABS.map((t) => t.key), drops: 'table' }) // ?table= is for the Database tab only
  const { isUnlocked, openLoginModal } = useVault()
  const [server, setServer] = useState(null)
  const [dbStats, setDbStats] = useState(null)
  const [diskStats, setDiskStats] = useState(null)
  const [workers, setWorkers] = useState(null)
  // Per-card loading flags so each card renders its own data the
  // moment its endpoint returns, and the slowest call doesn't gate the
  // whole page. `loading` is a derived "any card still has no data yet" boolean used only for the
  // small spinner pill in the header.
  const [serverLoading,  setServerLoading]  = useState(true)
  const [dbLoading,      setDbLoading]      = useState(true)
  const [diskLoading,    setDiskLoading]    = useState(true)
  const [workersLoading, setWorkersLoading] = useState(true)
  const [err, setErr] = useState(null)
  // Per-endpoint overlap guards. Each fetch's `finally` releases its
  // own ref, so a slow call doesn't block its sibling fetches.
  const inFlightServer  = useRef(false)
  const inFlightDb      = useRef(false)
  const inFlightDisk    = useRef(false)
  const inFlightWorkers = useRef(false)
  // Poll-interval control. Stored as raw ms so the timer can use it
  // directly; the UI splits it into "value + unit" for display. Persists
  // across reloads so the user's preference sticks.
  const [pollMs, setPollMs] = useState(() => {
    try {
      const stored = parseInt(localStorage.getItem(POLL_STORAGE_KEY) || '', 10)
      if (Number.isFinite(stored) && stored >= MIN_POLL_MS) return stored
    } catch {}
    return DEFAULT_POLL_MS
  })
  const [pollUnit, setPollUnit] = useState(() => {
    // Default unit: ms if the value is non-integer-seconds, else s.
    const init = (() => {
      try {
        const stored = parseInt(localStorage.getItem(POLL_STORAGE_KEY) || '', 10)
        return Number.isFinite(stored) ? stored : DEFAULT_POLL_MS
      } catch { return DEFAULT_POLL_MS }
    })()
    return init >= 1000 && init % 1000 === 0 ? 's' : 'ms'
  })
  const pollValue = useMemo(() => pollUnit === 's' ? pollMs / 1000 : pollMs, [pollMs, pollUnit])
  const minForUnit = pollUnit === 's' ? 0.1 : MIN_POLL_MS

  useEffect(() => { document.title = 'Settings · Siddharth Fulia' }, [])

  // Each endpoint owns its own overlap guard + loading flag. Fire-and-
  // forget on the tick — no Promise.all gating, no single slow call
  // holding up the rest. When an individual call returns, only its
  // card's state updates.
  // Distinguish transient browser-level fetch failures (TypeError:
  // Failed to fetch — CORS preflight, BE briefly down, Wi-Fi blip)
  // from real BE-side errors (500 / 401 / 404). The transient kind
  // is shown as a small "Reconnecting…" hint that disappears the
  // moment ANY endpoint succeeds. Real errors stay until the next
  // successful tick. Without this, every single poll cycle stamped
  // "Failed to fetch" into a scary red banner.
  const isTransientNetError = (e) =>
    typeof e === 'string' && (
      e.toLowerCase().includes('failed to fetch') ||
      e.toLowerCase().includes('network') ||
      e.toLowerCase().includes('load failed') ||
      /\b50[234]$/.test(e) // the web server in front answers while the API restarts
    )
  // Centralized "any endpoint completed" reconcile — keeps the err
  // state from going stale after recovery.
  const reconcile = (data, error) => {
    if (data && err) setErr(null)             // any success clears the banner
    else if (error)  setErr(error)
  }
  const fetchServer = async () => {
    if (inFlightServer.current) return
    inFlightServer.current = true
    try {
      const { data, error } = await adminServerStats()
      if (data) setServer(data)
      reconcile(data, error)
      setServerLoading(false)
    } finally { inFlightServer.current = false }
  }
  const fetchDb = async () => {
    if (inFlightDb.current) return
    inFlightDb.current = true
    try {
      const { data, error } = await adminDbStats()
      if (data) setDbStats(data)
      reconcile(data, error)
      setDbLoading(false)
    } finally { inFlightDb.current = false }
  }
  const fetchDisk = async () => {
    if (inFlightDisk.current) return
    inFlightDisk.current = true
    try {
      const { data, error } = await adminDiskStats()
      if (data) setDiskStats(data)
      reconcile(data, error)
      setDiskLoading(false)
    } finally { inFlightDisk.current = false }
  }
  const fetchWorkers = async () => {
    if (inFlightWorkers.current) return
    inFlightWorkers.current = true
    try {
      const { data, error } = await adminWorkers()
      if (data) setWorkers(data?.workers || [])
      reconcile(data, error)
      setWorkersLoading(false)
    } finally { inFlightWorkers.current = false }
  }

  // Aggregate "still loading something" — drives the header spinner pill.
  // The cards themselves show per-section skeletons via their own flags.
  // Only the open tab's own fetches count: the others haven't been asked for.
  const loading = tab === 'overview' ? (serverLoading || dbLoading || workersLoading)
    : tab === 'storage' && diskLoading

  // The fetch fns above are recreated on every render, but the polling
  // loops below need a stable reference. Refs hold the latest version
  // so the loop always calls the most up-to-date closure (matters for
  // any future state captured inside fetchX — today nothing relevant,
  // but keeps the pattern bulletproof for later edits).
  const fetchServerRef  = useRef(fetchServer);  fetchServerRef.current  = fetchServer
  const fetchDbRef      = useRef(fetchDb);      fetchDbRef.current      = fetchDb
  const fetchDiskRef    = useRef(fetchDisk);    fetchDiskRef.current    = fetchDisk
  const fetchWorkersRef = useRef(fetchWorkers); fetchWorkersRef.current = fetchWorkers

  // Per-endpoint poll loops. Each loop awaits its own fetch, sleeps
  // pollMs, fires again. Loops are GATED on the active tab so we don't
  // hammer Overview endpoints while the user is reading the Database
  // tab or browsing Cloudinary assets. Overview owns Server / DB /
  // Workers; Storage owns Disk; other tabs poll nothing here
  // (Visualize + DbExplorer + Cloudinary each manage their own fetches).
  // With a closed vault nobody asks; the loops go on as soon as it is open.
  useEffect(() => {
    if (!isUnlocked) return undefined
    const sleep = (ms) => new Promise(r => setTimeout(r, ms))
    let cancelled = false
    const runLoop = async (getFetch) => {
      while (!cancelled) {
        await getFetch()()
        if (cancelled) break
        await sleep(pollMs)
      }
    }
    if (tab === 'overview') {
      runLoop(() => fetchServerRef.current)
      runLoop(() => fetchDbRef.current)
      runLoop(() => fetchWorkersRef.current)
    } else if (tab === 'storage') {
      runLoop(() => fetchDiskRef.current)
    }
    return () => { cancelled = true }
  }, [pollMs, tab, isUnlocked])

  // Persist whichever ms value the user lands on.
  useEffect(() => {
    try { localStorage.setItem(POLL_STORAGE_KEY, String(pollMs)) } catch {}
  }, [pollMs])

  const handlePollValueChange = (v) => {
    if (v == null || Number.isNaN(v)) return
    const ms = pollUnit === 's' ? Math.round(v * 1000) : Math.round(v)
    if (ms < MIN_POLL_MS) {
      setPollMs(MIN_POLL_MS)
    } else {
      setPollMs(ms)
    }
  }

  // How often to ask again stands in the tabs that do: Overview, Storage and Visualize. It is
  // below the row of tabs, so that the row stays where it is when one of the others is chosen.
  const refreshEvery = (fastest = 0) => (
    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2 sm:justify-end">
      <span>Refresh every</span>
      <span className="flex gap-2">
        <InputNumber
          aria-label="Refresh every"
          value={pollValue}
          min={minForUnit}
          step={pollUnit === 's' ? 0.1 : 100}
          formatter={(v) => String(v ?? '')} // 2, not 2.0
          onChange={handlePollValueChange}
          className="!w-20"
        />
        <Select
          aria-label="Seconds or milliseconds"
          value={pollUnit}
          onChange={(u) => setPollUnit(u)}
          options={[
            { value: 'ms', label: 'ms' },
            { value: 's',  label: 's' },
          ]}
          className="!w-[4.5rem]"
        />
      </span>
      {pollMs < fastest && <span>Here every {fastest / 1000} s, never faster</span>}
    </div>
  )

  return (
    <div className="min-h-screen bg-bg text-ink-1 pt-24 sm:pt-32 pb-16 px-3 sm:px-6" style={{ fontVariantNumeric: 'tabular-nums' }}>
      <div className="max-w-6xl mx-auto">
        <header className="mb-6">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <h1 ref={followText} className="text-title font-semibold text-ink-1">
              Settings
            </h1>
            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
              Vault · Admin
            </span>
            {loading && (
              <span className="text-[10px] uppercase tracking-wider text-ink-3 flex items-center gap-1">
                <ReloadOutlined spin /> loading
              </span>
            )}
          </div>
          <p className="text-sm text-ink-2">
            This page shows how the site is doing.
          </p>
          {/* Only where the page asks again: elsewhere nothing would ever clear it. */}
          {!isUnlocked && (tab === 'overview' || tab === 'storage') && ( // the other tabs say it where the numbers stand
            <div role="alert" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-1"><p>The vault is closed, so nothing new comes in.</p><Button className="!min-h-[44px]" onClick={openLoginModal}>Open the vault</Button></div>
          )}
          {err && isUnlocked && (tab === 'overview' || tab === 'storage') && (
            isTransientNetError(err) ? (
              // Transient network blip — Oracle BE momentarily
              // unreachable, CORS preflight delayed, browser put
              // the request to sleep. Don't scare the user; the
              // next poll tick recovers on its own.
              <p className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] text-xs mt-2 font-mono inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Reconnecting to the server…
              </p>
            ) : (
              <p className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-xs mt-2 font-mono [overflow-wrap:anywhere]">{err}</p>
            )
          )}
        </header>

        <Tabs
          id="settings"
          activeKey={tab}
          onChange={setTab}
          renderTabBar={() => <CategoryRail kind="tabs" small label="Settings" panelId={`settings-panel-${tab}`} options={TABS} value={tab} onChange={setTab} className="mb-6" />}
          items={[
            {
              key: 'overview',
              children: (
                <div className="hs">
                  <ServerPanel data={server} loading={serverLoading} refresh={refreshEvery()} />
                  <QueuesLine on={tab === 'overview'} onOpen={() => setTab('queues')} />
                  <div className="ov-two">
                    <DatabasePanel data={dbStats} loading={dbLoading} />
                    <WorkersPanel rows={workers} loading={workersLoading} />
                  </div>
                </div>
              ),
            },
            {
              key: 'storage',
              children: <StorageTab data={diskStats} loading={diskLoading} onAsk={fetchDisk} refresh={refreshEvery()} />,
            },
            { key: 'server', children: <Suspense fallback={<CardSkeleton rows={6} />}><ServerTab onStorage={() => setTab('storage')} /></Suspense> },
            // It listens as long as it is there, so it goes when another tab is chosen.
            { key: 'queues', destroyOnHidden: true, children: <Suspense fallback={<CardSkeleton rows={6} />}><QueuesTab /></Suspense> },
            {
              key: 'visualize',
              children: <VisualizeTab pollMs={pollMs} refresh={refreshEvery(VISUALIZE_MIN_MS)} />,
            },
            {
              key: 'database',
              children: <DbExplorer />,
            },
            {
              key: 'apis',
              children: <ApisTab />,
            },
            {
              key: 'cloudinary',
              children: <CloudinaryTab />,
            },
            {
              key: 'keepalive',
              children: <KeepAliveTab />,
            },
            {
              key: 'agents',
              children: <AgentsTab />,
            },
            {
              key: 'scoreboards',
              children: <ScoreboardsTab />,
            },
            {
              key: 'rooms',
              children: <RoomsTab />,
            },
            { key: 'players', children: <PlayersTab /> },
            { key: 'games', children: <GamesTab /> },
            { key: 'algorithms', children: <Suspense fallback={<div aria-busy><Bone className="h-11" /><Bone className="mt-5 h-[460px] !rounded-[26px]" /></div>}><AlgorithmsTab /></Suspense> },
            { key: 'ml', children: <Suspense fallback={<Bone className="h-96" />}><MlTab /></Suspense> },
          ]}
        />
      </div>
    </div>
  )
}

// CardSkeleton — pulsing placeholder rows so a card with a pending
// fetch never collapses to "Loading…" text. Caller picks the row
// count; default 3 matches the typical server/db card height.
function CardSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-2 py-1">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="luxe-skeleton h-3"
          style={{ width: `${100 - (idx % 3) * 12}%` }} />
      ))}
    </div>
  )
}

export default function Settings() {
  return (
    <VaultGate
      label="Settings"
      subtitle="Only the owner can open this page."
    >
      <SettingsInner />
    </VaultGate>
  )
}
