import { Link } from 'react-router-dom';
import Icon from './Icon';
export default function PageHeader({ eyebrow = 'OVERVIEW', title, description }) {
  return (
    <section className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-2 text-[10px] font-extrabold tracking-[0.18em] text-violet-600">{eyebrow}</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
      </div>
      <Link
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700 hover:shadow-violet-300"
        to="/create-live"
      >
        <Icon name="plus" />
        New live stream
      </Link>
    </section>
  );
}
