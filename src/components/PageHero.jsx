/** Heading band of every page but the home page. */
const PageHero = ({ title, subtitle, children }) => (
  <section className="mb-band mb-page-hero">
    <div className="mb-wrap">
      <h1>{title}</h1>
      {subtitle && <p className="mb-lead">{subtitle}</p>}
      {children}
    </div>
  </section>
);

export default PageHero;
