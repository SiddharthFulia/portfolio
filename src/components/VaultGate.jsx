import { useState, useEffect } from 'react'
import { Input } from 'antd'
import { Button } from './ui'
import { VaultLock } from './VaultModal'

// Server-side-auth gate. The token is a JWT from /api/auth/vault-login;
// we attach it as Authorization: Bearer on protected requests via
// api/request.js. View/list endpoints stay public — only create/delete
// require the token.
//
// Token survives across browser sessions (localStorage). To revoke all
// sessions, rotate VAULT_JWT_SECRET on the BE.
const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'
const STORAGE_KEY = 'sid-vault-token'

export function getVaultToken() {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}

export function setVaultToken(token) {
  try {
    if (token) localStorage.setItem(STORAGE_KEY, token)
    else localStorage.removeItem(STORAGE_KEY)
    window.dispatchEvent(new Event('sid-vault-change')) // VaultContext hears of it: the rest of the page knows, too
  } catch {}
}

// The compact login panel — just the card, no full-screen wrapper.
// Use inside an Antd Modal or any container. Calls `onUnlocked()` once the
// JWT is in localStorage. Renders nothing if already unlocked.
export function VaultLoginPanel({ label = 'Unlock vault', subtitle, onUnlocked }) {
  const [attempt, setAttempt] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    if (!attempt) return
    setSubmitting(true); setError('')
    try {
      const res = await fetch(`${BE_URL}/api/auth/vault-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: attempt }),
        signal: AbortSignal.timeout(8000),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.data?.token) {
        setError(data?.message || 'Wrong password')
        setAttempt('')
        return
      }
      setVaultToken(data.data.token)
      onUnlocked?.()
    } catch {
      setError("Couldn't reach the server. Try again in a moment.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-[26px] border border-line bg-surface-1 px-6 pb-6 pt-8 text-center shadow-[0_44px_80px_-50px_rgb(0_0_0/0.4)] sm:px-8 sm:pb-8">
      <VaultLock />
      <h2 className="text-xl font-semibold text-ink-1">{label}</h2>
      <p className="mx-auto mt-1.5 max-w-[34ch] text-sm leading-relaxed text-ink-2">{subtitle ?? 'The word filter is off in here, and only you see what you make.'}</p>
      <Input.Password
        size="large"
        className="mt-6 min-h-12 text-left"
        placeholder="Access phrase"
        value={attempt}
        onChange={(e) => { setAttempt(e.target.value); if (error) setError('') }}
        onPressEnter={submit}
        status={error ? 'error' : ''}
        disabled={submitting}
        autoFocus
      />
      {error && <p role="alert" className="mo-nudge mt-2 text-sm text-rose-brand">{error}</p>}
      <Button variant="accent" size="large" block className="mt-3 !min-h-12 !font-semibold" onClick={submit} disabled={!attempt} loading={submitting}>Unlock</Button>
      <p className="mt-4 text-xs text-ink-3">It stays open here for 30 days.</p>
    </div>
  )
}

// Full-page wrapper — only used if you want to gate a whole page (not us anymore).
export default function VaultGate({ children, label = 'AI Studio', subtitle }) {
  const [state, setState] = useState(() => (getVaultToken() ? 'checking' : 'shut')), [silent, setSilent] = useState(false)

  // Only an answer closes the gate. A server that is away for a moment, as while it
  // restarts, says nothing about the login: then this waits and asks again.
  useEffect(() => {
    if (state !== 'checking') return undefined
    let on = true, timer = 0
    const ask = () => fetch(`${BE_URL}/api/auth/vault-status`, {
      headers: { Authorization: `Bearer ${getVaultToken()}` },
      signal: AbortSignal.timeout(6000),
    }).then((r) => {
      if (!on) return
      if (r.ok) setState('open')
      else if (r.status === 401 || r.status === 403) { setVaultToken(null); setState('shut') }
      else throw new Error(String(r.status))
    }).catch(() => { if (on) { setSilent(true); timer = setTimeout(ask, 2500) } })
    ask()
    return () => { on = false; clearTimeout(timer) }
  }, [state])

  if (state === 'checking') {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center gap-5 px-6 text-center">
        <div aria-hidden className="w-10 h-10 rounded-full border-2 border-line-strong border-t-accent animate-spin motion-reduce:animate-none" />
        <p role="status" className="min-h-[3em] max-w-[40ch] text-sm text-ink-2">{silent ? 'The server doesn\'t answer right now. This page goes on by itself as soon as it does.' : ''}</p>
      </div>
    )
  }
  if (state === 'open') return children
  return (
    <div className="min-h-screen bg-bg text-ink-1 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <VaultLoginPanel label={label} subtitle={subtitle} onUnlocked={() => setState('open')} />
      </div>
    </div>
  )
}
