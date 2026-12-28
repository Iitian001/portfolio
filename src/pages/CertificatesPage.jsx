import { useCallback, useState } from 'react';
import PageShell from '../components/PageShell';
import Lightbox from '../components/Lightbox';
import PageHero from '../components/PageHero';
import JsonLd from '../components/JsonLd';
import { certificates } from '../data/certificates';
import { usePageTitle } from '../hooks/usePageTitle';
import { graph, breadcrumbSchema } from '../lib/structuredData';

/** Cards in the first grid row are above the fold, so their images load eagerly. */
const EAGER_COUNT = 2;

const CertCard = ({ cert, index, onOpen }) => {
  const [imgError, setImgError] = useState(false);
  const hasLink = Boolean(cert.url) && cert.url !== '#';
  const eager = index < EAGER_COUNT;

  return (
    <article className="mb-cert-card">

      <button
        type="button"
        className="mb-cert-img-btn"
        onClick={() => onOpen(index)}
        aria-label={`View ${cert.title} certificate full size`}
      >
        {imgError ? (
          <div className="mb-img-placeholder">{cert.title}</div>
        ) : (
          <img
            src={cert.image}
            alt={`${cert.title} certificate from ${cert.issuer}`}
            className="mb-cert-img"
            width={cert.width}
            height={cert.height}
            // Only below-the-fold cards defer: a lazy image that never enters an
            // observed viewport is never requested at all, which left the whole
            // grid blank in some browsers.
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            decoding="async"
            onError={() => setImgError(true)}
          />
        )}
      </button>

      <div className="mb-cert-info">
        <div>
          <h2>{cert.title}</h2>
          <p>{cert.issuer}</p>
        </div>
        {/* Certificates without a public credential URL simply omit the link
            rather than rendering one that opens a blank tab. */}
        {hasLink && (
          <a
            href={cert.url}
            target="_blank"
            rel="noreferrer"
            className="mb-link"
            aria-label={`Verify ${cert.title} credential (opens in a new tab)`}
          >
            Verify
          </a>
        )}
      </div>
    </article>
  );
};

const CertificatesPage = () => {
  usePageTitle(
    'Certificates',
    'Certificates earned by Shreyash across AI engineering, data engineering and machine learning.',
  );

  const [openIndex, setOpenIndex] = useState(null);
  const open = openIndex !== null ? certificates[openIndex] : null;

  const close = useCallback(() => setOpenIndex(null), []);
  const step = useCallback(
    (delta) => setOpenIndex((i) => (i === null ? i : (i + delta + certificates.length) % certificates.length)),
    [],
  );

  return (
    <PageShell>
      {/* The credentials themselves are asserted on the Person schema in the
          served HTML, so this page only needs to place itself in the site. */}
      <JsonLd
        data={graph(breadcrumbSchema([['Home', '/'], ['Certificates', '/certificates']]))}
      />

      <PageHero title="Certificates" subtitle="Five courses finished in AI engineering, data and machine learning. Select one to read it full size." />

      <section className="mb-band mb-paper">
        <div className="mb-wrap mb-certs-grid" id="certificates">
        {certificates.map((cert, index) => (
          <CertCard key={cert.title} cert={cert} index={index} onOpen={setOpenIndex} />
        ))}
        </div>
      </section>

      {open && (
        <Lightbox
          src={open.image}
          alt={`${open.title} certificate from ${open.issuer}`}
          caption={`${open.title} — ${open.issuer}`}
          onClose={close}
          onPrev={certificates.length > 1 ? () => step(-1) : undefined}
          onNext={certificates.length > 1 ? () => step(1) : undefined}
        />
      )}
    </PageShell>
  );
};

export default CertificatesPage;
