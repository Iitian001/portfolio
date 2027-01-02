import { ArrowUpRight } from 'lucide-react';
import PageShell from '../components/PageShell';
import PageHero from '../components/PageHero';
import Reveal from '../components/Reveal';
import JsonLd from '../components/JsonLd';
import MergeLedger from '../components/MergeLedger';
import { usePageTitle } from '../hooks/usePageTitle';
import { graph, breadcrumbSchema } from '../lib/structuredData';
import { mergedListUrl, pulls, pullsFor, upstreamUrl, upstreams } from '../data/openSource';

const OpenSourcePage = () => {
  usePageTitle(
    'Open Source',
    `${pulls.length} pull requests by Shreyash Mishra merged into AutoGPT and TurboLLM, with what each one fixed or added.`,
  );

  return (
    <PageShell>
      <JsonLd data={graph(breadcrumbSchema([['Home', '/'], ['Open Source', '/open-source']]))} />

      <PageHero
        eyebrow={`Open source / ${pulls.length} merged`}
        title="The merge log"
        subtitle="Every pull request of mine merged into AutoGPT and TurboLLM: what was wrong, what changed, and a link to the review."
      >
        <nav className="sketch-jump" aria-label="Projects on this page">
          {upstreams.map((upstream) => (
            <a key={upstream.id} href={`#${upstream.id}`} className="sketch-btn sketch-btn--quiet">
              {upstream.name} <span className="sketch-jump-count">{pullsFor(upstream.id).length}</span>
            </a>
          ))}
        </nav>
      </PageHero>

      {upstreams.map((upstream) => {
        const merged = pullsFor(upstream.id);

        return (
          <section key={upstream.id} id={upstream.id} className="sketch-section sketch-upstream-section">
            <Reveal as="header" className="sketch-upstream-head">
              <div>
                <p className="sketch-eyebrow">{upstream.repo}</p>
                <h2 className="sketch-section-title">{upstream.name}</h2>
                <p className="sketch-section-lede">{upstream.about}</p>
              </div>

              <dl className="sketch-upstream-stats">
                <div>
                  <dt>Merged</dt>
                  <dd>{merged.length}</dd>
                </div>
                <div>
                  <dt>GitHub stars</dt>
                  <dd>{upstream.stars}</dd>
                </div>
                <div>
                  <dt>Written in</dt>
                  <dd className="sketch-upstream-lang">{upstream.language}</dd>
                </div>
              </dl>

              <p className="sketch-upstream-links">
                <a href={upstreamUrl(upstream)} target="_blank" rel="noreferrer" className="sketch-link">
                  Repository <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <a href={mergedListUrl(upstream)} target="_blank" rel="noreferrer" className="sketch-link">
                  Verify on GitHub <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </p>
            </Reveal>

            <MergeLedger pulls={merged} detailed showUpstream={false} />
          </section>
        );
      })}
    </PageShell>
  );
};

export default OpenSourcePage;
