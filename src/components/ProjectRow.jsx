import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import Reveal from './Reveal';
import { liveOf, sourceLabelOf, sourceOf } from '../data/projects';

/**
 * One project, as an editorial row: plate on one side, the words on the other.
 * Rows alternate sides on wide screens (see .sketch-work-row:nth-child(even)).
 *
 * Shared by the home page's selected work and the full /projects list, which is
 * why the heading level is a prop: under an h2 section title on the home page
 * and directly under the page's h1 on /projects, the right level differs.
 */
const ProjectRow = ({ project, index, eager = false, as: Heading = 'h3' }) => {
  const [imgError, setImgError] = useState(false);
  const source = sourceOf(project);
  const live = liveOf(project);

  return (
    <Reveal as="article" className="sketch-work-row">
      <Link
        to={`/project/${project.id}`}
        className="sketch-work-plate"
        style={{ aspectRatio: `${project.width} / ${project.height}` }}
        // The title link below already names this destination; a second
        // identical stop in the tab order helps nobody.
        tabIndex={-1}
        aria-hidden="true"
      >
        {imgError ? (
          <div className="sketch-img-placeholder">{project.title}</div>
        ) : (
          <img
            src={project.image}
            alt=""
            className="sketch-project-img"
            width={project.width}
            height={project.height}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgError(true)}
          />
        )}
      </Link>

      <div className="sketch-work-text">
        <p className="sketch-work-index">
          <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <span>{project.tech}</span>
        </p>

        <Heading className="sketch-work-title">
          <Link to={`/project/${project.id}`}>{project.title}</Link>
        </Heading>

        <p className="sketch-work-desc">{project.desc}</p>

        <ul className="sketch-work-facts">
          {source && <li>{sourceLabelOf(project)}</li>}
          {live && <li>Live</li>}
        </ul>

        <div className="sketch-work-links">
          <Link to={`/project/${project.id}`} className="sketch-link">
            Case study <ArrowRight size={16} aria-hidden="true" />
          </Link>
          {live && (
            <a href={live} target="_blank" rel="noreferrer" className="sketch-link">
              Visit site <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
          {source && (
            <a href={source} target="_blank" rel="noreferrer" className="sketch-link">
              <FaGithub size={15} aria-hidden="true" /> Source
            </a>
          )}
        </div>
      </div>
    </Reveal>
  );
};

export default ProjectRow;
