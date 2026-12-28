import { Link } from 'react-router-dom';
import PageShell from '../components/PageShell';
import PageHero from '../components/PageHero';
import { usePageTitle } from '../hooks/usePageTitle';

/**
 * Catch-all route. vercel.json rewrites everything to index.html, so every
 * typo'd or stale link in production lands here.
 */
const NotFoundPage = () => {
  usePageTitle('Page Not Found', undefined, { noindex: true });

  return (
    <PageShell>
      <PageHero title="This box is empty" subtitle="There is no page at this address. The link may be old or mistyped.">
        <Link to="/" className="mb-btn mb-btn--yellow">Go to the home page</Link>
      </PageHero>
    </PageShell>
  );
};

export default NotFoundPage;
