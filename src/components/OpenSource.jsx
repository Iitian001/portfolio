import { allMergedUrl, mergedCount, mergedListUrl, openSource, pullUrl } from '../data/openSource';

const format = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * Merged pull requests, one matchbook per project and one match per PR.
 */
const OpenSource = () => (
  <section id="open-source" className="mb-band mb-oss">
    <div className="mb-wrap">
      <div className="mb-section-head">
        <h2>Open source</h2>
        <p>
          {mergedCount} pull requests merged into two AI projects. Each match below is one of them.
        </p>
      </div>

      <div className="mb-books">
        {openSource.map(({ repo, name, about, stars, cover, pulls }) => (
          <article key={repo} className="mb-book">
            <header className={`mb-book-cover mb-book-cover--${cover}`}>
              <div>
                <h3><a href={`https://github.com/${repo}`} target="_blank" rel="noreferrer">{name}</a></h3>
                <p>{about}</p>
                <p className="mb-book-stars">{stars} stars on GitHub, December 2026</p>
              </div>
              <p className="mb-book-count"><strong>{pulls.length}</strong> merged</p>
            </header>

            <ul className="mb-pulls">
              {pulls.map(({ number, date, title, summary }) => (
                <li key={number}>
                  <h4><a href={pullUrl(repo, number)} target="_blank" rel="noreferrer">{title}</a></h4>
                  <p>{summary}</p>
                  <p className="mb-pull-meta">
                    #{number}, merged <time dateTime={date}>{format.format(new Date(date))}</time>
                  </p>
                </li>
              ))}
            </ul>

            <a className="mb-link" href={mergedListUrl(repo)} target="_blank" rel="noreferrer">
              See them on GitHub
            </a>
          </article>
        ))}
      </div>

      <p className="mb-oss-more">
        I have also had pull requests merged into{' '}
        <a href={pullUrl('reactjs/react.dev', 8625)} target="_blank" rel="noreferrer">react.dev</a> and others.{' '}
        <a href={allMergedUrl} target="_blank" rel="noreferrer">Every merged pull request</a>
      </p>
    </div>
  </section>
);

export default OpenSource;
