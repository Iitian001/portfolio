// The sections JavaScript draws, as plain HTML for readers and crawlers without it.
import { certificates } from '../data/certificates.js';
import { openSource, pullUrl } from '../data/openSource.js';
import { skills } from '../data/skills.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

export const plainText = () => `<noscript><h2>Merged pull requests</h2>${openSource
  .map((o) => `<h3>${esc(o.name)}</h3>${list(o.pulls.map((p) => `<a href="${pullUrl(o.repo, p.number)}">${esc(p.title)}</a>. ${esc(p.summary)}`))}`)
  .join('')}<h2>Skills</h2>${list(skills.map((k) => esc(k.name)))}<h2>Certificates</h2>${list(certificates.map((c) => `${esc(c.title)}, ${esc(c.issuer)}`))}</noscript>`;
