import Icon from '../components/Icon';
import PageHeader from '../components/PageHeader';
export default function BroadcastPage({ model }) {
  const {
    broadcasts,
    video,
    streamKeys,
    loop,
    encodingProfile,
    error,
    pending,
    setStreamKeys,
    setLoop,
    setEncodingProfile,
    selectVideo,
    startBroadcast,
  } = model;
  const latestBroadcast = broadcasts[0];
  const changeKey = (i, value) =>
    setStreamKeys(streamKeys.map((key, index) => (index === i ? value : key)));
  const canStart = Boolean(video && streamKeys.some((key) => key.trim())) && !pending;
  const input =
    'mt-2 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';
  return (
    <div className="mx-auto max-w-6xl p-5 sm:p-8 lg:p-10">
      <PageHeader
        eyebrow="CREATE"
        title="Create a live stream"
        description="Start another live stream with this video or choose a different local file."
      />
      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm shadow-slate-200/70">
        <div className="flex items-start justify-between gap-4 border-b bg-gradient-to-r from-white to-violet-50/60 p-5 sm:p-7">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Broadcast setup</h2>
            <p className="mt-1 text-sm text-slate-500">
              Your stream key is used only by the local FFmpeg process.
            </p>
          </div>
          <span
            className="h-fit rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-700"
          >
            {broadcasts.length} stream{broadcasts.length === 1 ? '' : 's'}
          </span>
        </div>
        {error && (
          <p
            className="mx-5 mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 sm:mx-7"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-5">
          <form
            className="space-y-6 lg:col-span-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (canStart) startBroadcast();
            }}
          >
            <label className="block text-sm font-semibold text-slate-700">
              Video source{' '}
              <small className="ml-1 font-normal text-slate-400">MP4, MKV, MOV, AVI, or WebM</small>
              <span className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input className={input} value={video} readOnly placeholder="No video selected" />
                <button
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-100 px-4 text-sm font-bold text-violet-700 transition hover:bg-violet-200 disabled:cursor-not-allowed disabled:opacity-50"
                  type="button"
                  onClick={selectVideo}
                  disabled={pending}
                >
                  <Icon name="upload" size={16} />
                  Choose video
                </button>
              </span>
            </label>
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                YouTube stream keys{' '}
                <small className="ml-1 font-normal text-slate-400">One key per channel.</small>
              </label>
              {streamKeys.map((key, i) => (
                <div className="mt-2 flex gap-2" key={i}>
                  <input
                    className={input.replace('mt-2 ', '')}
                    type="password"
                    value={key}
                    onChange={(e) => changeKey(i, e.target.value)}
                    placeholder={`Stream key ${i + 1}`}
                    disabled={pending}
                  />
                  {streamKeys.length > 1 && (
                    <button
                      className="rounded-lg px-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                      type="button"
                      onClick={() => setStreamKeys(streamKeys.filter((_, index) => index !== i))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button
                className="mt-3 inline-flex items-center gap-1 rounded-lg py-1 text-sm font-bold text-violet-700 transition hover:text-violet-900 disabled:opacity-50"
                type="button"
                onClick={() => setStreamKeys([...streamKeys, ''])}
                disabled={pending}
              >
                <Icon name="plus" size={16} />
                Add destination
              </button>
            </div>
            <label className="flex items-center justify-between gap-4 rounded-xl border bg-slate-50 p-4 text-sm font-semibold text-slate-700">
              <span>Loop video continuously <small className="mt-0.5 block font-normal text-slate-500">Restart playback automatically when it ends.</small></span>
              <input
                className="size-5 accent-violet-600"
                type="checkbox"
                checked={loop}
                onChange={(e) => setLoop(e.target.checked)}
                disabled={pending}
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Encoding profile
              <select
                className={input}
                value={encodingProfile}
                onChange={(e) => setEncodingProfile(e.target.value)}
                disabled={pending}
              >
                <option value="economy">Economy — lower bandwidth</option>
                <option value="balanced">Balanced — 4.5 Mbps</option>
                <option value="quality">Quality — 6 Mbps</option>
              </select>
            </label>
            <div className="flex flex-col justify-between gap-3 border-t pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
              <span>
                You can create another stream while other broadcasts are live.
              </span>
              <button
                className="rounded-xl bg-violet-600 px-5 py-2.5 font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!canStart}
              >
                {pending ? 'Starting…' : 'Start another stream'}
              </button>
            </div>
          </form>
          <aside className="h-fit rounded-2xl border border-violet-100 bg-violet-50/70 p-5 sm:p-6 lg:col-span-2">
            <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-700 shadow-sm">
              {latestBroadcast?.status || 'ready'}
            </span>
            <h3 className="mt-4 text-lg font-bold">
              {latestBroadcast?.status === 'live' ? 'Latest stream is live' : 'Ready for another stream'}
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">{latestBroadcast?.message || 'Configure a video and destination, then start your first stream.'}</p>
            <dl className="mt-5 divide-y divide-violet-100 text-sm">
              {[
                ['Running', broadcasts.filter(({ status }) => ['starting', 'live', 'stopping'].includes(status)).length],
                ['Video', video ? 'Selected' : 'Not selected'],
                ['Destinations', streamKeys.filter((key) => key.trim()).length],
                ['Profile', encodingProfile],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between py-3">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-semibold capitalize">{value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>
    </div>
  );
}
