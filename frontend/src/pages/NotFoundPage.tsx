import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Feedback';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage({ message = "We couldn't find the page you were looking for." }) {
  useDocumentTitle('Not found');

  return (
    <EmptyState title="Not found">
      <p className="muted">{message}</p>
      <Link to="/" className="btn btn--primary">
        Go to the homepage
      </Link>
    </EmptyState>
  );
}
