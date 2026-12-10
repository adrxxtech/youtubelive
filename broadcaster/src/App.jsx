import { useEffect, useState } from 'react'
import './App.css'

const initialBroadcast = {
  status: 'idle',
  source: null,
  startedAt: null,
  message: 'Ready to start a broadcast.',
}

function App() {
  const [system, setSystem] = useState(null)
  const [video, setVideo] = useState('')
  const [streamKey, setStreamKey] = useState('')
  const [loop, setLoop] = useState(true)
  const [broadcast, setBroadcast] = useState(initialBroadcast)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const getElectronAPI = () => {
    if (!window.electronAPI) {
      throw new Error('Electron IPC is unavailable. Open the app with npm run dev and use the Electron window.')
    }
    return window.electronAPI
  }

  useEffect(() => {
    const electronAPI = window.electronAPI
    if (!electronAPI) return undefined

    let mounted = true
    const unsubscribe = electronAPI.onBroadcastStatus((status) => {
      if (mounted) setBroadcast(status)
    })
    electronAPI.getBroadcastStatus().then((status) => {
      if (mounted) setBroadcast(status)
    }).catch((reason) => {
      if (mounted) setError(reason.message || 'Unable to read broadcast status.')
    })

    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [])

  const getSystemInfo = async () => {
    try {
      setError('')
      setSystem(await getElectronAPI().getSystemInfo())
    } catch (reason) {
      setError(reason.message || 'Unable to get system information.')
    }
  }

  const selectVideo = async () => {
    try {
      setError('')
      const selectedVideo = await getElectronAPI().selectVideo()
      if (selectedVideo) setVideo(selectedVideo)
    } catch (reason) {
      setError(reason.message || 'Unable to open the video picker.')
    }
  }

  const startBroadcast = async () => {
    try {
      setPending(true)
      setError('')
      const status = await getElectronAPI().startBroadcast({
        source: video,
        streamKey,
        loop,
      })
      setBroadcast(status)
      // Stream keys are not persisted and are cleared after reaching FFmpeg.
      setStreamKey('')
    } catch (reason) {
      setError(reason.message || 'Unable to start the broadcast.')
    } finally {
      setPending(false)
    }
  }

  const stopBroadcast = async () => {
    try {
      setPending(true)
      setError('')
      setBroadcast(await getElectronAPI().stopBroadcast())
    } catch (reason) {
      setError(reason.message || 'Unable to stop the broadcast.')
    } finally {
      setPending(false)
    }
  }

  const isActive = ['starting', 'live', 'stopping'].includes(broadcast.status)

  return (
    <main className="broadcaster">
      <header>
        <p className="eyebrow">LOCAL ELECTRON BROADCASTER</p>
        <h1>Stream a video to YouTube</h1>
        <p className="subtitle">FFmpeg runs on this computer. No web server or API is used.</p>
      </header>

      <section className="panel" aria-labelledby="broadcast-title">
        <div className="panel-heading">
          <div>
            <h2 id="broadcast-title">Broadcast setup</h2>
            <p>Select a local video and enter the YouTube stream key from YouTube Studio.</p>
          </div>
          <span className={`status status-${broadcast.status}`}>{broadcast.status}</span>
        </div>

        <label className="field">
          <span>Video file</span>
          <div className="file-control">
            <input value={video} readOnly placeholder="No video selected" />
            <button type="button" onClick={selectVideo} disabled={isActive || pending}>Choose video</button>
          </div>
        </label>

        <label className="field">
          <span>YouTube stream key</span>
          <input
            type="password"
            value={streamKey}
            onChange={(event) => setStreamKey(event.target.value)}
            placeholder="Paste stream key"
            autoComplete="off"
            disabled={isActive || pending}
          />
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={loop}
            onChange={(event) => setLoop(event.target.checked)}
            disabled={isActive || pending}
          />
          Loop video continuously
        </label>

        <div className="actions">
          <button type="button" className="primary" onClick={startBroadcast} disabled={!video || !streamKey || isActive || pending}>
            {pending && broadcast.status !== 'live' ? 'Starting…' : 'Start broadcast'}
          </button>
          <button type="button" className="danger" onClick={stopBroadcast} disabled={!isActive || pending}>
            Stop broadcast
          </button>
        </div>

        <p className="broadcast-message" role="status">{broadcast.message}</p>
        {broadcast.source && <p className="selected-source">Source: {broadcast.source}</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <section className="panel system-panel" aria-labelledby="system-title">
        <div className="panel-heading">
          <div>
            <h2 id="system-title">Desktop information</h2>
            <p>Useful for confirming the machine that is running FFmpeg.</p>
          </div>
          <button type="button" onClick={getSystemInfo}>Refresh</button>
        </div>
        {system && (
          <dl className="system-info">
            <div><dt>OS</dt><dd>{system.platform}</dd></div>
            <div><dt>CPU</dt><dd>{system.cpu}</dd></div>
            <div><dt>Architecture</dt><dd>{system.architecture}</dd></div>
          </dl>
        )}
      </section>
    </main>
  )
}

export default App
