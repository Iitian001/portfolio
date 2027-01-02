import { ArrowUpRight, GitMerge } from 'lucide-react';
import Reveal from './Reveal';
import { inline } from '../lib/inline';
import {
  TYPE_LABEL,
  formatMerged,
  getUpstream,
  issueUrl,
  pullUrl,
} from '../data/openSource';

/**
 * The merge log: one row per merged pull request, hung off a single rail, the
 * way a merge shows up in a commit graph.
 *
 * Two densities from one component so the home page and /open-source cannot
 * drift apart. `detailed` adds the summary, the specifics and the issue link;
 * without it a row is a single line that links straight to the pull request.
 *
 * It is an ordered list because the order is the content: newest first.
 */
const MergeLedger = ({ pulls, detailed = false, showUpstream = true }) => (
  <ol className={detailed ? 'sketch-ledger sketch-ledger--detailed' : 'sketch-ledger'}>
    {pulls.map((pull, index) => {
      const upstream = getUpstream(pull.upstream);
      const issue = issueUrl(pull);

      return (
        <Reveal
          as="li"
          key={`${pull.upstream}-${pull.number}`}
          className="sketch-ledger-row"
          // Staggered within a screenful, not down the whole list: the last of
          // thirteen rows should not wait a second to appear.
          delay={(index % 4) * 50}
        >
          <span className="sketch-ledger-node" aria-hidden="true">
            <GitMerge size={13} />
          </span>

          <div className="sketch-ledger-meta">
            <time dateTime={pull.mergedAt}>{formatMerged(pull.mergedAt)}</time>
            {showUpstream && <span className="sketch-ledger-upstream">{upstream.name}</span>}
            <span className={`sketch-tag sketch-tag--${pull.type}`}>{TYPE_LABEL[pull.type]}</span>
            {detailed && <span className="sketch-ledger-area">{pull.area}</span>}
          </div>

          <h3 className="sketch-ledger-title">
            <a href={pullUrl(pull)} target="_blank" rel="noreferrer">
              {pull.title}
              <span className="sketch-ledger-number"> #{pull.number}</span>
              <span className="sketch-visually-hidden"> (opens on GitHub)</span>
            </a>
          </h3>

          {detailed && (
            <div className="sketch-ledger-body">
              <p className="sketch-ledger-summary">{inline(pull.summary)}</p>

              <ul className="sketch-ledger-details">
                {pull.details.map((detail) => (
                  <li key={detail}>{inline(detail)}</li>
                ))}
              </ul>

              <p className="sketch-ledger-links">
                <a href={pullUrl(pull)} target="_blank" rel="noreferrer">
                  Pull request #{pull.number} <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                {issue && (
                  <a href={issue} target="_blank" rel="noreferrer">
                    Issue #{pull.issue} <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
              </p>
            </div>
          )}
        </Reveal>
      );
    })}
  </ol>
);

export default MergeLedger;
