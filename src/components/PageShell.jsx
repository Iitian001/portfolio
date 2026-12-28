import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import { StrikerPattern } from './ProjectBox';

/**
 * The frame every page sits in: skip link, header, main landmark, footer.
 *
 * `tabIndex={-1}` on <main> is what lets the skip link move focus: without it a
 * browser scrolls to the target but leaves focus in the nav.
 */
const PageShell = ({ children }) => (
  <div className="mb-body">
    <a href="#main" className="mb-skip-link">Skip to content</a>
    <StrikerPattern />
    <SiteHeader />
    <main id="main" tabIndex={-1}>{children}</main>
    <SiteFooter />
  </div>
);

export default PageShell;
