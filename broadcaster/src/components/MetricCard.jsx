import Icon from './Icon';
const tones = {
  violet: 'bg-violet-100 text-violet-600',
  blue: 'bg-sky-100 text-sky-600',
  orange: 'bg-orange-100 text-orange-600',
};
export default function MetricCard({ icon, tone, label, value, text }) {
  return (
    <article className="flex min-h-31 gap-4 rounded-2xl border bg-white p-5 shadow-sm shadow-slate-200/60 transition hover:-translate-y-0.5 hover:shadow-md">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon name={icon} />
      </span>
      <div>
        <small className="block text-[10px] font-bold tracking-[0.12em] text-slate-400">{label}</small>
        <strong className="my-1 block text-2xl font-bold tracking-tight text-slate-800">{value}</strong>
        <em className="text-xs not-italic text-slate-500">{text}</em>
      </div>
    </article>
  );
}
