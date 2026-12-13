import { useEffect } from 'react';
import PageHeader from '../components/PageHeader';

const gb = (bytes) => `${(bytes / 1024 ** 3).toFixed(1)} GB`;

export default function SettingsPage({ model }) {
  const { system, error, refreshSystem } = model;

  // refreshSystem is recreated with the app model; settings only needs the initial load.
  useEffect(() => {
    refreshSystem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = [
    ['Platform', system?.platform || 'Loading…'],
    ['Architecture', system?.architecture || '—'],
    ['CPU', system?.cpu || '—'],
    ['Memory available', system ? `${gb(system.freeMemory)} of ${gb(system.totalMemory)}` : '—'],
  ];

  return (
    <div className="mx-auto max-w-6xl p-5 sm:p-8 lg:p-10">
      <PageHeader eyebrow="SETTINGS" title="Application settings" description="System information for this local broadcaster." />
      <section className="max-w-2xl rounded-2xl border bg-white p-5 shadow-sm shadow-slate-200/70 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">System information</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">Used locally to help troubleshoot streaming.</p>
          </div>
          <button className="rounded-xl border px-3.5 py-2.5 text-sm font-bold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700" onClick={refreshSystem}>
            Refresh
          </button>
        </div>
        {error && <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <dl className="mt-6 grid gap-2">
          {rows.map(([label, value]) => (
            <div className="flex justify-between gap-4 rounded-xl bg-slate-50 p-4 text-sm" key={label}>
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-right font-semibold text-slate-700">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
