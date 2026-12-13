import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import PageHeader from '../components/PageHeader';

const activeStatuses = new Set(['starting', 'live', 'stopping']);

export default function LiveStreamsPage({ model }) {
  const { broadcasts, pending, stopBroadcast } = model;
  const running = broadcasts.filter(({ status }) => activeStatuses.has(status));

  return (
    <div className="mx-auto max-w-6xl p-5 sm:p-8 lg:p-10">
      <PageHeader
        eyebrow="CONTROL ROOM"
        title="Live streams"
        description="Run up to ten independent broadcasts at once. Each can reuse the same video or use a different source and YouTube destination."
      />
      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          ['live', 'RUNNING NOW', running.length, 'Streams currently using FFmpeg'],
          ['monitor', 'TOTAL CREATED', broadcasts.length, 'Retained for this app session'],
          ['video', 'CAPACITY', `${Math.max(0, 10 - running.length)} left`, 'Concurrent stream slots available'],
        ].map(([icon, label, value, detail]) => (
          <article className="flex gap-3 rounded-2xl border bg-white p-4 shadow-sm shadow-slate-200/70" key={label}>
            <span className="grid size-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><Icon name={icon} /></span>
            <div><p className="text-[10px] font-bold tracking-widest text-slate-400">{label}</p><strong className="mt-0.5 block text-xl text-slate-800">{value}</strong><p className="mt-0.5 text-xs text-slate-500">{detail}</p></div>
          </article>
        ))}
      </section>
      {broadcasts.length === 0 ? (
        <section className="rounded-2xl border border-dashed bg-white px-6 py-14 text-center shadow-sm shadow-slate-200/70">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-violet-100 text-violet-700"><Icon name="live" /></span>
          <h2 className="mt-4 text-lg font-bold">No streams yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Create a stream, then return here to start or stop additional live broadcasts independently.</p>
          <Link className="mt-5 inline-flex rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700" to="/create-live">Create first stream</Link>
        </section>
      ) : (
        <section className="grid gap-4">
          {broadcasts.map((broadcast) => {
            const isActive = activeStatuses.has(broadcast.status);
            const isLive = broadcast.status === 'live';
            return (
              <article className="rounded-2xl border bg-white p-5 shadow-sm shadow-slate-200/70 sm:p-6" key={broadcast.id}>
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${isLive ? 'bg-rose-100 text-rose-600' : isActive ? 'bg-amber-100 text-amber-700' : broadcast.status === 'error' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>{broadcast.status}</span>
                      <span className="text-xs text-slate-400">Started {new Date(broadcast.startedAt).toLocaleString()}</span>
                    </div>
                    <h2 className="mt-3 truncate text-base font-bold text-slate-800">{broadcast.source}</h2>
                    <p className="mt-1 text-sm text-slate-500">{broadcast.message}</p>
                  </div>
                  {isActive ? <button className="shrink-0 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50" disabled={pending || broadcast.status === 'stopping'} onClick={() => stopBroadcast(broadcast.id)}>{broadcast.status === 'stopping' ? 'Stopping…' : 'Stop stream'}</button> : <Link className="shrink-0 rounded-xl border px-4 py-2.5 text-center text-sm font-bold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700" to="/create-live">Start another</Link>}
                </div>
                <dl className="mt-5 grid gap-3 border-t pt-4 text-sm sm:grid-cols-3">
                  <div><dt className="text-xs text-slate-500">Destinations</dt><dd className="mt-1 font-semibold">{broadcast.destinations} YouTube channel{broadcast.destinations === 1 ? '' : 's'}</dd></div>
                  <div><dt className="text-xs text-slate-500">Encoding</dt><dd className="mt-1 font-semibold capitalize">{broadcast.encodingProfile}</dd></div>
                  <div><dt className="text-xs text-slate-500">Stream ID</dt><dd className="mt-1 truncate font-mono text-xs text-slate-600">{broadcast.id}</dd></div>
                </dl>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
