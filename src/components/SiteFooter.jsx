import { site } from '../data/site';

const SiteFooter = () => (
  <footer className="mb-footer">
    <div className="mb-striker" aria-hidden="true" />
    <div className="mb-wrap mb-footer-row">
      <p className="mb-footer-name">{site.fullName}</p>
      <nav aria-label="Elsewhere">
        <a href={site.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={site.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <a href={`mailto:${site.email}`}>{site.email}</a>
      </nav>
      {/* Derived from the clock so the notice doesn't silently go stale. */}
      <p>&copy; {new Date().getFullYear()} {site.fullName}</p>
    </div>
  </footer>
);

export default SiteFooter;
