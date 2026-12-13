import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import MetricCard from '../components/MetricCard';
import PageHeader from '../components/PageHeader';

export default function DashboardPage({ model }) {
  const { broadcast, active, video } = model;
  const isLive = broadcast.status === 'live';
  const started = broadcast.startedAt
    ? `Started ${new Date(broadcast.startedAt).toLocaleString()}`
    : 'Not started yet';
  return (
    <div className="page">
      <PageHeader
        title="Good morning, Jordan"
        description="Here is what is happening with your live streams."
      />
      <section className="metrics" aria-label="Broadcast summary">
        <MetricCard
          icon="live"
          tone="violet"
          label="CURRENT STATUS"
          value={isLive ? 'Live' : 'Offline'}
          text={isLive ? 'Broadcast running' : 'Ready when you are'}
        />
        <MetricCard
          icon="video"
          tone="blue"
          label="VIDEO SOURCE"
          value={video ? 'Selected' : 'None'}
          text={video ? 'Video ready to stream' : 'Choose a video to begin'}
        />
        <MetricCard
          icon="monitor"
          tone="orange"
          label="DESTINATIONS"
          value={active ? 'Active' : '0'}
          text={active ? 'YouTube RTMP connected' : 'No active broadcasts'}
        />
      </section>
      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-title">
            <div>
              <h2>Stream preview</h2>
              <p className="muted">Your local broadcast output</p>
            </div>
            {isLive && <span className="status live">LIVE</span>}
          </div>
          <div className={'stream-preview ' + (isLive ? 'on-air' : '')}>
            {isLive && <span className="live-badge">LIVE</span>}
            <span className="preview-glow" />
            <div className="preview-content">
              <span className="play-circle">
                <Icon name="play" />
              </span>
              <p>{isLive ? 'Broadcast is running' : 'Ready for your video'}</p>
              <small>{video || 'Select a local video to get started'}</small>
            </div>
          </div>
          <div className="stream-info">
            <div>
              <h3>{broadcast.message}</h3>
              <p>{started}</p>
            </div>
            <Link className="secondary-button" to={active ? '/live' : '/create-live'}>
              {active ? 'Open control room' : 'Set up stream'}
            </Link>
          </div>
        </article>
        <article className="panel activity">
          <div className="panel-title">
            <div>
              <h2>Recent activity</h2>
              <p className="muted">Your latest stream events</p>
            </div>
          </div>
          <div className="activity-row">
            <span className="activity-icon">
              <Icon name={isLive ? 'live' : 'check'} size={16} />
            </span>
            <span>
              <b>{isLive ? 'Broadcast is live' : 'Broadcast workspace ready'}</b>
              <small>{broadcast.message}</small>
            </span>
          </div>
          <div className="activity-row">
            <span className="activity-icon">
              <Icon name="video" size={16} />
            </span>
            <span>
              <b>{video ? 'Video selected' : 'No video selected'}</b>
              <small>{video || 'Choose a source in Create live.'}</small>
            </span>
          </div>
        </article>
      </section>
    </div>
  );
}
