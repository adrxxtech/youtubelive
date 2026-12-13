import { Link } from 'react-router-dom';
import Icon from './Icon';
export default function PageHeader({ eyebrow = 'OVERVIEW', title, description }) {
  return (
    <section className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      <Link className="create-button" to="/create-live">
        <Icon name="plus" />
        New live stream
      </Link>
    </section>
  );
}
