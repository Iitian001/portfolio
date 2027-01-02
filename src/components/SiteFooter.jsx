import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Reveal from './Reveal';
import { site } from '../data/site';

const SiteFooter = () => (
  <Reveal as="footer" className="sketch-footer">
    <div className="sketch-footer-lead">
      <p className="sketch-footer-signature">Have something worth building?</p>
      <a className="sketch-footer-email" href={`mailto:${site.email}`}>{site.email}</a>
    </div>

    <div className="sketch-footer-meta">
      <nav className="sketch-footer-links" aria-label="Footer">
        <Link to="/projects">Work</Link>
        <Link to="/open-source">Open source</Link>
        <Link to="/certificates">Certificates</Link>
        <a href={site.github} target="_blank" rel="noreferrer">
          GitHub <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <a href={site.linkedin} target="_blank" rel="noreferrer">
          LinkedIn <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </nav>

      {/* Derived from the clock so the notice doesn't silently go stale. */}
      <p className="sketch-footer-copy">&copy; {new Date().getFullYear()} {site.fullName}</p>
    </div>
  </Reveal>
);

export default SiteFooter;
