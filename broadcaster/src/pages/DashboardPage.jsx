import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import MetricCard from '../components/MetricCard';
import PageHeader from '../components/PageHeader';
export default function DashboardPage({ model }) {
  const { broadcasts, active, video } = model;
  const broadcast = broadcasts.find(({ status }) => status === 'live') || broadcasts[0];
  const isLive = broadcasts.some(({ status }) => status === 'live');
  const started = broadcast?.startedAt
    ? `Latest started ${new Date(broadcast.startedAt).toLocaleString()}`
    : 'Not started yet';
  return (
    <div className="mx-auto max-w-360 p-5 sm:p-8 lg:p-10">
      <PageHeader
        title="Good morning, Jordan"
        description="Here is what is happening with your live streams."
      />
      <section className="mb-5 grid gap-4 md:grid-cols-3">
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
          value={broadcasts.filter(({ status }) => ['starting', 'live', 'stopping'].includes(status)).length}
          text={active ? 'YouTube RTMP connected' : 'No active broadcasts'}
        />
      </section>
      <section className="grid gap-5 lg:grid-cols-5">
        <article className="rounded-2xl border bg-white p-5 shadow-sm shadow-slate-200/70 sm:p-6 lg:col-span-3">
          <div className="flex justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Stream preview</h2>
              <p className="mt-1 text-sm text-slate-500">Your local broadcast output</p>
            </div>
            {isLive && (
              <span className="h-fit rounded-full bg-rose-100 px-2.5 py-1 text-[10px] font-bold tracking-wider text-rose-600">
                LIVE
              </span>
            )}
          </div>
          <div
            className={`relative mt-5 grid h-56 place-items-center overflow-hidden rounded-xl bg-gradient-to-br shadow-inner ${isLive ? 'from-violet-800 via-slate-900 to-rose-400' : 'from-slate-700 via-slate-900 to-indigo-900'} text-white`}
          >
            <div className="relative text-center">
              <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full border border-white/50 bg-white/10">
                <Icon name="play" />
              </span>
              <p className="font-bold">
                {isLive ? 'Broadcast is running' : 'Ready for your video'}
              </p>
              <small className="mt-1 block max-w-80 truncate text-slate-300">
                {video || 'Select a local video to get started'}
              </small>
            </div>
          </div>
          <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold">{broadcast?.message || 'No broadcasts created yet.'}</h3>
              <p className="mt-1 text-xs text-slate-500">{started}</p>
            </div>
            <Link
              className="rounded-xl border px-3.5 py-2.5 text-center text-xs font-bold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
              to={active ? '/live' : '/create-live'}
            >
              {active ? 'Open control room' : 'Set up stream'}
            </Link>
          </div>
        </article>
        <article className="rounded-2xl border bg-white p-5 shadow-sm shadow-slate-200/70 sm:p-6 lg:col-span-2">
          <h2 className="text-lg font-bold">Recent activity</h2>
          <p className="mt-1 text-sm text-slate-500">Your latest stream events</p>
          {[
            [
              isLive ? 'live' : 'check',
              isLive ? 'Broadcast is live' : 'Broadcast workspace ready',
              broadcast?.message || 'No broadcasts created yet.',
            ],
            [
              'video',
              video ? 'Video selected' : 'No video selected',
              video || 'Choose a source in Create live.',
            ],
          ].map(([icon, title, detail]) => (
            <div key={title} className="flex gap-3 border-b border-slate-100 py-5 last:border-0">
              <span className="grid size-9 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <Icon name={icon} size={16} />
              </span>
              <span className="min-w-0">
                <b className="block text-xs">{title}</b>
                <small className="mt-1 block truncate text-[11px] text-slate-500">{detail}</small>
              </span>
            </div>
          ))}
        </article>
      </section>
    </div>
  );
}
