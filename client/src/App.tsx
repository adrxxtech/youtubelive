import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type User = { id: number; username: string }
type Stream = { id: string; source: string; status: 'running' | 'stopped'; pid: number; targets: number }
type StreamsResponse = { streams: Stream[]; total: number; running: number }
type StreamDraft = { id: number; source: string; streamKey: string }
type NetworkStats = { available: boolean; download_bps: number; upload_bps: number; session_download_bytes: number; session_upload_bytes: number; estimated_stream_upload_bps: number; estimated_stream_upload_bytes: number }
type Tab = 'overview' | 'streams' | 'start' | 'settings'
type Toast = { id: number; text: string; type: 'success' | 'error' | 'info' }

declare global {
  interface Window {
    desktopApi?: {
      request: (path: string, method?: string, body?: unknown) => Promise<{ status: number; data: unknown }>
    }
  }
}

async function request(url: string, options: RequestInit = {}) {
  if (window.desktopApi) {
    const response = await window.desktopApi.request(
      url,
      options.method || 'GET',
      options.body ? JSON.parse(String(options.body)) : undefined,
    )
    const data = response.data as Record<string, unknown>
    if (response.status < 200 || response.status >= 300) throw new Error(String(data.error || 'Something went wrong.'))
    return data
  }
  const response = await fetch(url, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...options.headers }, ...options })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'Something went wrong.')
  return data
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [tab, setTab] = useState<Tab>('overview')
  const [data, setData] = useState<StreamsResponse>({ streams: [], total: 0, running: 0 })
  const [network, setNetwork] = useState<NetworkStats | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [drafts, setDrafts] = useState<StreamDraft[]>([{ id: 1, source: 'video.mp4', streamKey: '' }])
  const [loading, setLoading] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const toast = (text: string, type: Toast['type'] = 'info') => {
    const id = Date.now(); setToasts((items) => [...items, { id, text, type }])
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 4000)
  }
  const loadStreams = async () => {
    try { setData(await request('/api/streams/')) } catch (error) {
      if (error instanceof Error && error.message !== 'Authentication is required.') toast(error.message, 'error')
    }
  }
  const loadNetwork = async () => {
    try { setNetwork(await request('/api/system/network/')) } catch { /* Stream data remains usable if host metrics are unavailable. */ }
  }

  useEffect(() => { request('/api/auth/me/').then(({ user }) => { setUser(user); return loadStreams() }).catch(() => undefined).finally(() => setChecking(false)) }, [])
  useEffect(() => {
    if (!user) return
    const interval = window.setInterval(loadStreams, 15000)
    return () => window.clearInterval(interval)
  }, [user])
  useEffect(() => {
    if (!user) return
    loadNetwork()
    const interval = window.setInterval(loadNetwork, 1000)
    return () => window.clearInterval(interval)
  }, [user])

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault(); setLoading(true)
    try { const result = await request('/api/auth/login/', { method: 'POST', body: JSON.stringify({ username, password }) }); setUser(result.user); setPassword(''); await loadStreams(); toast(`Welcome back, ${result.user.username}.`, 'success') }
    catch (error) { toast(error instanceof Error ? error.message : 'Could not sign in.', 'error') } finally { setLoading(false) }
  }
  const handleStart = async (event: FormEvent) => {
    event.preventDefault(); setLoading(true)
    try {
      await request('/api/streams/bulk/', { method: 'POST', body: JSON.stringify({ streams: drafts.map(({ source, streamKey }) => ({ source, stream_key: streamKey, loop: true })) }) })
      setDrafts([{ id: Date.now(), source: 'video.mp4', streamKey: '' }]); await loadStreams(); setTab('streams')
      toast(`${drafts.length} live stream${drafts.length === 1 ? '' : 's'} started.`, 'success')
    } catch (error) { toast(error instanceof Error ? error.message : 'Could not start streams.', 'error') } finally { setLoading(false) }
  }
  const stopStream = async (id: string) => {
    try { await request(`/api/streams/${id}/`, { method: 'DELETE' }); await loadStreams(); toast('Stream stopped.', 'info') }
    catch (error) { toast(error instanceof Error ? error.message : 'Could not stop stream.', 'error') }
  }
  const logout = async () => { try { await request('/api/auth/logout/', { method: 'POST' }); setUser(null); setData({ streams: [], total: 0, running: 0 }); toast('You have been signed out.', 'info') } catch { toast('Could not sign out.', 'error') } }

  if (checking) return <main className="app-shell"><p className="loading">Loading…</p></main>
  return <main className="app-shell"><div className="toast-stack" aria-live="polite">{toasts.map((item) => <div className={`toast ${item.type}`} key={item.id}>{item.text}</div>)}</div>
    {!user ? <Login username={username} password={password} loading={loading} setUsername={setUsername} setPassword={setPassword} onSubmit={handleLogin} /> : <div className="workspace">
      <aside className="sidebar"><div className="brand">● <span>LiveControl</span></div><nav>
        <TabButton label="Overview" active={tab === 'overview'} onClick={() => setTab('overview')} />
        <TabButton label="Live streams" badge={data.running} active={tab === 'streams'} onClick={() => setTab('streams')} />
        <TabButton label="Start stream" active={tab === 'start'} onClick={() => setTab('start')} />
        <TabButton label="Settings" active={tab === 'settings'} onClick={() => setTab('settings')} />
      </nav><div className="account"><span>{user.username}</span><button onClick={logout}>Sign out</button></div></aside>
      <section className="content"><header className="topbar"><div><span className="eyebrow">YouTube Live</span><h1>{tab === 'overview' ? 'Overview' : tab === 'streams' ? 'Live streams' : tab === 'start' ? 'Start a stream' : 'Settings'}</h1></div><button className="refresh" onClick={loadStreams}>↻ Refresh</button></header>
        {tab === 'overview' && <Overview data={data} network={network} goTo={setTab} />}
        {tab === 'streams' && <Streams streams={data.streams} onStop={stopStream} />}
        {tab === 'start' && <BulkStartForm drafts={drafts} loading={loading} setDrafts={setDrafts} onSubmit={handleStart} />}
        {tab === 'settings' && <section className="panel"><h2>Streaming settings</h2><p>Streams use the configured YouTube RTMP address and loop by default. Stream keys are never returned or stored in the dashboard.</p></section>}
      </section>
    </div>}</main>
}

function Login({ username, password, loading, setUsername, setPassword, onSubmit }: { username: string; password: string; loading: boolean; setUsername: (value: string) => void; setPassword: (value: string) => void; onSubmit: (event: FormEvent) => void }) {
  return <section className="login-card"><span className="eyebrow">YouTube Live</span><h1>Welcome back</h1><p>Sign in to manage your live streams.</p><form onSubmit={onSubmit}><label>Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><button disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button></form></section>
}
function BulkStartForm({ drafts, loading, setDrafts, onSubmit }: { drafts: StreamDraft[]; loading: boolean; setDrafts: (value: StreamDraft[]) => void; onSubmit: (event: FormEvent) => void }) {
  const update = (id: number, field: 'source' | 'streamKey', value: string) => setDrafts(drafts.map((draft) => draft.id === id ? { ...draft, [field]: value } : draft))
  const add = () => setDrafts([...drafts, { id: Date.now(), source: 'video.mp4', streamKey: '' }])
  const remove = (id: number) => setDrafts(drafts.filter((draft) => draft.id !== id))
  return <form className="panel form-panel" onSubmit={onSubmit}><h2>Start multiple streams</h2><p>Add a video and stream key for every channel. Reusing the same video path encodes it once and fans it out to the listed channels.</p><p className="notice">This saves CPU/GPU, but every YouTube channel still needs its own upload bandwidth.</p><div className="drafts">{drafts.map((draft, index) => <div className="draft" key={draft.id}><div className="draft-title"><strong>Channel {index + 1}</strong>{drafts.length > 1 && <button type="button" className="remove" onClick={() => remove(draft.id)}>Remove</button>}</div><label>Video path<input value={draft.source} onChange={(event) => update(draft.id, 'source', event.target.value)} required /></label><label>YouTube stream key<input type="password" value={draft.streamKey} onChange={(event) => update(draft.id, 'streamKey', event.target.value)} required /></label></div>)}</div><button type="button" className="add-stream" onClick={add}>+ Add another channel</button><button disabled={loading}>{loading ? 'Starting…' : `Start ${drafts.length} stream${drafts.length === 1 ? '' : 's'}`}</button></form>
}
function TabButton({ label, badge, active, onClick }: { label: string; badge?: number; active: boolean; onClick: () => void }) { return <button className={`tab ${active ? 'active' : ''}`} onClick={onClick}>{label}{badge !== undefined && <span>{badge}</span>}</button> }
function formatBytes(value: number) { if (value < 1024) return `${value} B`; const units = ['KB', 'MB', 'GB', 'TB']; let amount = value; let index = -1; do { amount /= 1024; index += 1 } while (amount >= 1024 && index < units.length - 1); return `${amount.toFixed(amount >= 10 ? 0 : 1)} ${units[index]}` }
function Overview({ data, network, goTo }: { data: StreamsResponse; network: NetworkStats | null; goTo: (tab: Tab) => void }) { return <><div className="metric-grid"><div className="metric"><span>Live now</span><strong>{data.running}</strong></div><div className="metric"><span>All streams</span><strong>{data.total}</strong></div><div className="metric"><span>Stopped</span><strong>{data.total - data.running}</strong></div></div><section className="panel network-panel"><div className="panel-header"><div><h2>Server network</h2><p>Updates every second on the machine running FFmpeg.</p></div></div>{network?.available ? <div className="network-grid"><div><span>Upload now</span><strong>{formatBytes(network.upload_bps)}/s</strong></div><div><span>Download now</span><strong>{formatBytes(network.download_bps)}/s</strong></div><div><span>Host data uploaded</span><strong>{formatBytes(network.session_upload_bytes)}</strong></div><div><span>Estimated stream data</span><strong>{formatBytes(network.estimated_stream_upload_bytes)}</strong><small>{formatBytes(network.estimated_stream_upload_bps)}/s expected</small></div></div> : <p className="empty">Network counters are not available on this server.</p>}</section><section className="panel"><div className="panel-header"><div><h2>Recent streams</h2><p>Your stream status refreshes every 15 seconds.</p></div><button onClick={() => goTo('start')}>Start stream</button></div>{data.streams.length ? <StreamRows streams={data.streams.slice(0, 5)} /> : <p className="empty">No streams yet. Start one when you are ready.</p>}</section></> }
function Streams({ streams, onStop }: { streams: Stream[]; onStop: (id: string) => void }) { return <section className="panel"><div className="panel-header"><div><h2>All streams</h2><p>One FFmpeg process is used per live stream.</p></div></div>{streams.length ? <StreamRows streams={streams} onStop={onStop} /> : <p className="empty">No streams have been started.</p>}</section> }
function StreamRows({ streams, onStop }: { streams: Stream[]; onStop?: (id: string) => void }) { return <div className="stream-list">{streams.map((stream) => <div className="stream-row" key={stream.id}><span className={`status ${stream.status}`} /> <div><strong>{stream.source.split('/').pop()}</strong><small>{stream.id.slice(0, 8)} · PID {stream.pid} · {stream.targets} channel{stream.targets === 1 ? '' : 's'}</small></div><span className="state">{stream.status}</span>{onStop && stream.status === 'running' && <button className="stop" onClick={() => onStop(stream.id)}>Stop</button>}</div>)}</div> }

export default App
