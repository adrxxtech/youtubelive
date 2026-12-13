import PageHeader from '../components/PageHeader';

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-6xl p-5 sm:p-8 lg:p-10">
      <PageHeader eyebrow="PROFILE" title="Your profile" description="Account details for this broadcaster workspace." />
      <section className="max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm shadow-slate-200/70 sm:p-10">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-gradient-to-br from-orange-300 to-rose-500 text-2xl font-bold text-white ring-8 ring-rose-50">JD</div>
        <h2 className="mt-6 text-xl font-bold tracking-tight">Jordan Davis</h2>
        <p className="mt-2 inline-flex rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">Creator plan</p>
        <p className="mt-6 border-t pt-6 text-sm leading-6 text-slate-500">This desktop app does not require an online account. Your streaming details stay on this device.</p>
      </section>
    </div>
  );
}
