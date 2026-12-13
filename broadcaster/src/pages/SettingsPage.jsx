import { useEffect } from 'react'
import PageHeader from '../components/PageHeader'

const bytesToGb = (bytes) => `${(bytes / 1024 ** 3).toFixed(1)} GB`
export default function SettingsPage({ model }) {
  const { system, error, refreshSystem } = model
  useEffect(() => {
    refreshSystem()
  // The initial request should run once; the action is recreated with the UI model.
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="page"><PageHeader eyebrow="SETTINGS" title="Application settings" description="System information for this local broadcaster." /><section className="panel preferences"><div className="panel-title"><div><h2>System information</h2><p className="muted">Used locally to help troubleshoot streaming.</p></div><button className="secondary-button" onClick={refreshSystem}>Refresh</button></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="system-grid"><span><span>Platform</span><b>{system?.platform || 'Loading…'}</b></span><span><span>Architecture</span><b>{system?.architecture || '—'}</b></span><span><span>CPU</span><b>{system?.cpu || '—'}</b></span><span><span>Memory available</span><b>{system ? `${bytesToGb(system.freeMemory)} of ${bytesToGb(system.totalMemory)}` : '—'}</b></span></div></section></div>
}
