import Icon from './Icon';
export default function MetricCard({ icon, tone, label, value, text }) {
  return (
    <article>
      <span className={'metric-icon ' + tone}>
        <Icon name={icon} />
      </span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        <em className="good">{text}</em>
      </div>
    </article>
  );
}
