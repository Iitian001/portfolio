/**
 * Title block for the inner pages. Shared by /projects, /open-source,
 * /certificates, the 404 page and the "project not found" branch.
 *
 * These headings are above the fold, so the entrance is a plain CSS animation
 * rather than a scroll observer — nothing here waits on JavaScript.
 */
const PageHero = ({ eyebrow, title, subtitle, children }) => (
  <section className="sketch-page-hero">
    {eyebrow && <p className="sketch-eyebrow sketch-enter">{eyebrow}</p>}

    <h1 className="sketch-page-title sketch-enter sketch-enter--slide">{title}</h1>

    {subtitle && <p className="sketch-page-subtitle sketch-enter sketch-enter--2">{subtitle}</p>}

    {children && <div className="sketch-page-hero-actions sketch-enter sketch-enter--3">{children}</div>}
  </section>
);

export default PageHero;
