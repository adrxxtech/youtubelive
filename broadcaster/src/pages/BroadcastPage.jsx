import Icon from '../components/Icon';
import PageHeader from '../components/PageHeader';

export default function BroadcastPage({ model, controlRoom = false }) {
  const {
    broadcast,
    video,
    streamKeys,
    loop,
    encodingProfile,
    error,
    pending,
    active,
    setStreamKeys,
    setLoop,
    setEncodingProfile,
    selectVideo,
    startBroadcast,
    stopBroadcast,
  } = model;
  const changeKey = (index, value) =>
    setStreamKeys(streamKeys.map((key, keyIndex) => (keyIndex === index ? value : key)));
  const canStart = Boolean(video && streamKeys.some((key) => key.trim())) && !active && !pending;
  return (
    <div className="page">
      <PageHeader
        eyebrow={controlRoom ? 'CONTROL ROOM' : 'CREATE'}
        title={controlRoom ? 'Live running' : 'Create a live stream'}
        description={
          controlRoom
            ? 'Monitor or stop your active broadcast.'
            : 'Select a video and connect it to YouTube Live.'
        }
      />
      <section className="panel setup-panel">
        <div className="panel-title">
          <div>
            <h2>Broadcast setup</h2>
            <p className="muted">Your stream key is used only by the local FFmpeg process.</p>
          </div>
          <span className={'status ' + broadcast.status}>{broadcast.status}</span>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="setup-grid">
          <form
            className="setup-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (canStart) startBroadcast();
            }}
          >
            <label>
              Video source <small>MP4, MKV, MOV, AVI, or WebM</small>
              <span className="file-field">
                <input
                  value={video}
                  readOnly
                  placeholder="No video selected"
                  aria-label="Selected video"
                />
                <button type="button" onClick={selectVideo} disabled={pending}>
                  <Icon name="upload" size={16} />
                  Choose video
                </button>
              </span>
            </label>
            <label>
              YouTube stream keys{' '}
              <small>Add one key for each channel you want to broadcast to.</small>
            </label>
            {streamKeys.map((key, index) => (
              <div className="key-row" key={index}>
                <input
                  type="password"
                  value={key}
                  onChange={(event) => changeKey(index, event.target.value)}
                  placeholder={`Stream key ${index + 1}`}
                  autoComplete="off"
                  aria-label={`YouTube stream key ${index + 1}`}
                  disabled={active || pending}
                />
                {streamKeys.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setStreamKeys(streamKeys.filter((_, keyIndex) => keyIndex !== index))
                    }
                    disabled={active || pending}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="add-destination"
              onClick={() => setStreamKeys([...streamKeys, ''])}
              disabled={active || pending}
            >
              <Icon name="plus" size={14} />
              Add destination
            </button>
            <label className="switch-row">
              <span>
                Loop video continuously <small>Restart the source when it reaches the end.</small>
              </span>
              <input
                type="checkbox"
                checked={loop}
                onChange={(event) => setLoop(event.target.checked)}
                disabled={active || pending}
              />
              <i />
            </label>
            <label>
              Encoding profile{' '}
              <select
                value={encodingProfile}
                onChange={(event) => setEncodingProfile(event.target.value)}
                disabled={active || pending}
              >
                <option value="economy">Economy — lower bandwidth</option>
                <option value="balanced">Balanced — 4.5 Mbps</option>
                <option value="quality">Quality — 6 Mbps</option>
              </select>
            </label>
            <div className="form-footer">
              <span>
                {active
                  ? 'Settings are locked while the broadcast is active.'
                  : 'The video and stream key stay on this device.'}
              </span>
              {active ? (
                <button
                  type="button"
                  className="stop-button"
                  onClick={stopBroadcast}
                  disabled={pending}
                >
                  {pending ? 'Stopping…' : 'Stop broadcast'}
                </button>
              ) : (
                <button className="go-live" disabled={!canStart}>
                  {pending ? 'Starting…' : 'Start broadcast'}
                </button>
              )}
            </div>
          </form>
          <aside className="stream-status">
            <span className={'status ' + broadcast.status}>{broadcast.status}</span>
            <h3>{broadcast.status === 'live' ? 'You are live' : 'Stream status'}</h3>
            <p>{broadcast.message}</p>
            <div>
              <span>Video</span>
              <b>{video ? 'Selected' : 'Not selected'}</b>
            </div>
            <div>
              <span>Destinations</span>
              <b>{streamKeys.filter((key) => key.trim()).length}</b>
            </div>
            <div>
              <span>Profile</span>
              <b>{encodingProfile}</b>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
