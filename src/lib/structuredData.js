// JSON-LD builders.
//
// The rest of the SEO work on this site tells crawlers *where* pages are —
// canonical URLs, a sitemap, robots.txt. None of it tells them *what* they are
// about, or that all of it describes one person. That is what these schemas do:
// they turn "some pages that mention Shreyash" into a single identified entity
// with a job title, verifiable credentials and a body of work.
//
// vite.config.js writes the whole graph into index.html, so crawlers that do not
// run JavaScript still see it.
import { site } from '../data/site.js';
import { skills } from '../data/skills.js';
import { certificates } from '../data/certificates.js';

// Stable fragment ids, so every schema can point at the same nodes instead of
// repeating them. A crawler treats two identical @id values as one entity.
export const PERSON_ID = `${site.url}/#person`;
export const SITE_ID = `${site.url}/#website`;

const absolute = (path) => `${site.url}${path}`;

export const personSchema = () => ({
  '@type': 'Person',
  '@id': PERSON_ID,
  name: site.fullName,
  alternateName: site.name,
  url: `${site.url}/`,
  image: absolute('/portrait.webp'),
  jobTitle: site.role,
  email: `mailto:${site.email}`,
  address: { '@type': 'PostalAddress', addressCountry: site.location },
  // The accounts that prove this is the same person elsewhere. This is the
  // single most useful key here — it is how a search engine reconciles the
  // GitHub, LinkedIn and Instagram profiles with this site.
  sameAs: [site.github, site.linkedin, site.instagram],
  knowsAbout: skills.map((skill) => skill.name),
  // Only credentials with a public verification URL are asserted. Claiming one
  // that cannot be checked adds nothing a crawler can trust.
  hasCredential: certificates
    .filter((cert) => cert.url)
    .map((cert) => ({
      '@type': 'EducationalOccupationalCredential',
      name: cert.title,
      url: cert.url,
      credentialCategory: 'certificate',
      recognizedBy: { '@type': 'Organization', name: cert.issuer },
    })),
});

export const websiteSchema = () => ({
  '@type': 'WebSite',
  '@id': SITE_ID,
  url: `${site.url}/`,
  name: site.fullName,
  description: `Portfolio of ${site.fullName} — ${site.role}.`,
  inLanguage: 'en',
  author: { '@id': PERSON_ID },
  publisher: { '@id': PERSON_ID },
});

/** Where each project's section starts on the page. */
export const SECTIONS = { artbloom: 'work', 'ui-artbloom': 'ui', 'local-dive': 'local-dive', 'design-craft': 'design-craft' };

/** One project, as the work of the person above. */
export const projectSchema = (project) => ({
  '@type': 'CreativeWork',
  '@id': `${site.url}/#${SECTIONS[project.id]}-work`,
  name: project.title,
  description: project.desc,
  url: `${site.url}/#${SECTIONS[project.id]}`,
  // Left out entirely for work with nothing public to point at.
  ...(project.link && { sameAs: [project.link, project.source].filter(Boolean) }),
  keywords: project.stack.join(', '),
  author: { '@id': PERSON_ID },
  isPartOf: { '@id': SITE_ID },
});

/** Several schemas in the single @graph document a page should emit. */
export const graph = (...schemas) => ({ '@context': 'https://schema.org', '@graph': schemas.filter(Boolean) });
