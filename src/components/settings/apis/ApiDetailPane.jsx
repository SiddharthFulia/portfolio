// Endpoint detail view — the "View 2" of the APIs tab.
//
// Shows path + method + category, redacted upstream (hostname only),
// auth / rate limit / cache TTL, params list, 24h average + max latency,
// 24h volume, error count, and a "Test" button that fires a
// sample request with the example params baked into the catalog entry
// and renders the response inline.

import { useState, useMemo } from 'react'
import { Tag, Empty, Modal } from 'antd'
import {
  ArrowLeftOutlined, SafetyOutlined,
  ThunderboltOutlined, LinkOutlined, PlayCircleOutlined,
  WarningOutlined, KeyOutlined,
} from '@ant-design/icons'
import { Button } from '../../ui'
import LineChart from './charts/LineChart'
import { hourLabel } from './ApisOverview'
import { notice } from '../../../lib/notice'
import { readAnswer } from '../../../lib/plainError'

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

// Hostname-only redaction. Never leak the full upstream URL.
function hostOnly(upstream) {
  if (!upstream) return 'not proxied'
  try {
    if (/^https?:\/\//i.test(upstream)) return new URL(upstream).hostname
    return upstream
  } catch { return upstream }
}
function displayPath(path) {
  if (!path) return '—'
  return String(path).replace(/^\/api\//, '').replace(/^\//, '')
}
function fmtTtl(secs) {
  if (secs == null || !Number.isFinite(Number(secs))) return 'none'
  const s = Number(secs)
  if (s === 0) return 'none'
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.round(s / 60)} min`
  return `${Math.round(s / 3600)} h`
}

// A single stat pill used along the top of the detail header.
function InfoPill({ icon, label, value, tint = 'gray' }) {
  const tintMap = {
    gray:    'bg-ink-1/[0.04] text-ink-2 border-line',
    amber:   'bg-amber-500/10 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] border-amber-400/30',
    cyan:    'bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border-cyan-400/30',
    emerald: 'bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] border-emerald-400/30',
    rose:    'bg-rose-500/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] border-rose-400/30',
  }[tint]
  return (
    <div className={`inline-flex max-w-full items-start gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-[10px] ${tintMap}`}>
      {icon}
      <span className="shrink-0 text-ink-3 uppercase tracking-wider font-bold">{label}</span>
      <span className="min-w-0 text-ink-1 [overflow-wrap:anywhere]">{value}</span>
    </div>
  )
}

function Panel({ title, subtitle, children, right }) {
  return (
    <div className="rounded-2xl border border-line bg-ink-1/[0.02] p-3">
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <div>
          <div className="text-xs font-bold text-ink-1">{title}</div>
          {subtitle && <div className="text-[10px] text-ink-3 font-mono mt-0.5">{subtitle}</div>}
        </div>
        {right}
      </div>
      {children}
    </div>
  )
}

export default function ApiDetailPane({ endpoint, hours = [], onBack }) {
  const [testing, setTesting]     = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [testError, setTestError] = useState(null)

  if (!endpoint) {
    return (
      <Panel title="No endpoint selected" subtitle="Pick a row from the table to inspect it.">
        <Empty description={<span className="text-xs text-ink-3 font-bold">Nothing to show.</span>} />
      </Panel>
    )
  }

  const params = endpoint.params || []
  const calls  = endpoint.calls24h || 0
  const errors = endpoint.errors24h || 0

  const latencyData = useMemo(() => hours.map((iso, i) => ({
    label: hourLabel(iso),
    avg: endpoint.hourlyAvg[i] ?? null,
    max: endpoint.hourlyMax[i] ?? null,
  })), [endpoint, hours])

  const volumeData = useMemo(() => hours.map((iso, i) => ({
    label: hourLabel(iso), calls: endpoint.hourly[i] || 0,
  })), [endpoint, hours])

  // The catalog's example URL already has its path and query filled in;
  // body params are built from their examples.
  const method = (endpoint.method || 'GET').toUpperCase()
  const testUrl = endpoint.exampleUrl || endpoint.path
  const canTest = !/\/:/.test(testUrl)

  // Anything but a GET can write or delete real data, so ask first.
  const onTest = () => {
    if (method === 'GET') { runTest(); return }
    Modal.confirm({
      title: `Send a real ${method}?`,
      content: `This runs ${method} ${testUrl} on the live backend with the example values. It may change or delete data.`,
      okText: 'Send it',
      okButtonProps: { danger: true },
      autoFocusButton: 'cancel',
      centered: true,
      onOk: () => { runTest() },
    })
  }

  const runTest = async () => {
    setTesting(true)
    setTestResult(null)
    setTestError(null)
    try {
      const url = `${BE_URL}${testUrl}`
      const opts = {
        method,
        headers: { 'Content-Type': 'application/json' },
      }
      // Vault-gated endpoints — attach the JWT.
      try {
        const t = localStorage.getItem('sid-vault-token')
        if (t) opts.headers.Authorization = `Bearer ${t}`
      } catch {}
      if (method !== 'GET') {
        const body = params.filter(p => p.source === 'body' && p.example != null)
        opts.body = JSON.stringify(Object.fromEntries(body.map(p => [p.name, p.example])))
      }
      const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(15000) })
      const contentType = res.headers.get('content-type') || ''
      let body
      if (contentType.includes('application/json')) {
        body = await readAnswer(res)
      } else {
        const text = await res.text()
        body = { _raw: text.slice(0, 4000) }
      }
      setTestResult({ status: res.status, ok: res.ok, body })
      if (res.ok) notice.success(`Test → ${res.status}`)
      else       notice.warning(`Test → ${res.status}`)
    } catch (err) {
      setTestError(err.message || 'Request failed')
      notice.error(`Test failed: ${err.message}`)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.04] p-3">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Button variant="subtle" size="small" onClick={onBack}>
            <ArrowLeftOutlined /> Back to overview
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="primary"
              size="small"
              onClick={onTest}
              disabled={testing || !canTest}
              title={canTest ? `${method} ${testUrl}` : 'This path needs an id the catalog has no example for'}
            >
              <PlayCircleOutlined /> {testing ? 'Testing…' : 'Send test request'}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Tag color={endpoint.method === 'POST' ? 'gold' : endpoint.method === 'DELETE' ? 'red' : 'blue'} className="!m-0 !text-[10px] !font-mono">
            {endpoint.method || 'GET'}
          </Tag>
          <span className="font-mono text-sm text-ink-1 break-all">
            {displayPath(endpoint.path)}
          </span>
          {endpoint.category && (
            <Tag color="purple" className="!m-0 !text-[10px] !font-mono">{endpoint.category}</Tag>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <InfoPill
            icon={<LinkOutlined />}
            label="Upstream"
            value={hostOnly(endpoint.upstream)}
            tint="cyan"
          />
          <InfoPill
            icon={<KeyOutlined />}
            label="Auth"
            value={endpoint.auth || 'public'}
            tint={endpoint.auth ? 'amber' : 'gray'}
          />
          <InfoPill
            icon={<SafetyOutlined />}
            label="Rate limit"
            value={endpoint.rateLimit || 'none'}
            tint="gray"
          />
          <InfoPill
            icon={<ThunderboltOutlined />}
            label="Cache TTL"
            value={fmtTtl(endpoint.cacheTtl)}
            tint="emerald"
          />
        </div>
        {endpoint.description && (
          <p className="text-xs text-ink-2 mt-3 leading-relaxed [overflow-wrap:anywhere]">
            {endpoint.description}
          </p>
        )}
      </div>

      {/* ── Params + Charts row ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <Panel
          title="Parameters"
          subtitle={params.length ? `${params.length} param${params.length === 1 ? '' : 's'}` : 'No params required'}
        >
          {params.length === 0 ? (
            <div className="text-[11px] text-ink-3 py-4 text-center font-mono">No params</div>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto show-scrollbar pr-1 [overflow-wrap:anywhere]" data-lenis-prevent>
              {params.map((p, i) => (
                <div key={p.name || i} className="rounded-lg border border-line bg-ink-1/[0.05] p-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[11px] text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]">{p.name}</span>
                    <Tag color="default" className="!text-[9px] !font-mono !m-0 !px-1.5">{p.type || 'string'}</Tag>
                    {p.required && (
                      <Tag color="red" className="!text-[9px] !font-mono !m-0 !px-1.5">required</Tag>
                    )}
                  </div>
                  {p.helper && (
                    <p className="text-[10px] text-ink-3 font-mono mt-1">{p.helper}</p>
                  )}
                  {p.example != null && (
                    <div className="text-[10px] text-ink-2 font-mono mt-1">
                      <span className="text-ink-3">example:</span>{' '}
                      <span className="text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">{typeof p.example === 'object' ? JSON.stringify(p.example) : String(p.example)}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Latency · last 24h"
          subtitle="Average + slowest response (ms)."
        >
          <LineChart
            data={latencyData}
            xKey="label"
            series={[
              { key: 'avg', name: 'average', color: '#f59e0b' },
              { key: 'max', name: 'slowest', color: '#f43f5e' },
            ]}
            height={200}
          />
        </Panel>

        <Panel
          title="Call volume · last 24h"
          subtitle="Requests per hour."
        >
          <LineChart
            data={volumeData}
            xKey="label"
            series={[{ key: 'calls', name: 'Calls', color: '#d946ef' }]}
            height={200}
            showLegend={false}
          />
        </Panel>
      </div>

      {/* ── Recent errors ─────────────────────────────────── */}
      <Panel
        title="Errors · last 24h"
        subtitle="Responses with a 4xx or 5xx status."
        right={
          <Tag color={errors ? 'red' : 'green'} className="!text-[10px] !font-mono !m-0">{errors || 'clean'}</Tag>
        }
      >
        <div className="text-[11px] text-ink-3 py-4 text-center font-mono [overflow-wrap:anywhere]">
          {!calls
            ? 'No calls in the last 24 hours.'
            : errors
              ? `${errors} of ${calls} calls failed (${endpoint.errorRate.toFixed(1)}%). Only counts are stored; see the server log for each one.`
              : `All ${calls} calls succeeded.`}
        </div>
      </Panel>

      {/* ── Test result ───────────────────────────────────── */}
      {(testResult || testError) && (
        <Panel
          title="Test response"
          subtitle="Live response from the endpoint."
          right={
            testResult
              ? <Tag color={testResult.ok ? 'green' : 'red'} className="!text-[10px] !font-mono !m-0">
                  {testResult.status}
                </Tag>
              : <Tag color="red" className="!text-[10px] !font-mono !m-0">error</Tag>
          }
        >
          {testError ? (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-xs font-mono [overflow-wrap:anywhere]">
              <WarningOutlined className="mr-1" /> {testError}
            </div>
          ) : (
            <pre className="font-mono text-[10px] leading-relaxed bg-ink-1/[0.05] border border-line p-2 rounded-lg max-h-[320px] overflow-auto whitespace-pre-wrap break-all text-ink-1">
              {(() => {
                try { return JSON.stringify(testResult.body, null, 2) }
                catch { return String(testResult.body) }
              })()}
            </pre>
          )}
        </Panel>
      )}
    </div>
  )
}
