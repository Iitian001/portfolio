import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { getProject, liveOf, sourceLabelOf, sourceOf, stackOf } from '../data/projects';
import PageShell from '../components/PageShell';
import PageHero from '../components/PageHero';
import JsonLd from '../components/JsonLd';
import { usePageTitle } from '../hooks/usePageTitle';
import { inline } from '../lib/inline';
import { graph, projectSchema, breadcrumbSchema } from '../lib/structuredData';

/**
 * One labelled part of the case study. Returns nothing at all when the field is
 * absent, which is what lets projects.js treat every prose field as optional: a
 * project with no `outcome` yet shows no empty "Outcome" heading.
 */
const CaseSection = ({ title, body, delay }) => {
  if (!body) return null;

  return (
    <section className={`sketch-case-block sketch-enter sketch-enter--${delay}`}>
      <h2 className="sketch-case-title">{title}</h2>
      <p className="sketch-case-body">{body}</p>
    </section>
  );
};

const ProjectDetailPage = () => {
  const { id } = useParams();
  const [imgError, setImgError] = useState(false);
  const project = getProject(id);

  // An unknown :id is a dead URL, not a page worth indexing.
  usePageTitle(project ? project.title : 'Project Not Found', project?.desc, {
    noindex: !project,
  });

  useEffect(() => {
    setImgError(false);
  }, [id]);

  if (!project) {
    return (
      <PageShell>
        <PageHero
          eyebrow="Work"
          title="Project not found"
          subtitle={<>There's no project called &ldquo;{id}&rdquo; here.</>}
        >
          <Link to="/projects" className="sketch-btn sketch-btn--quiet sketch-detail-back">
            <ArrowLeft size={18} /> Back to work
          </Link>
        </PageHero>
      </PageShell>
    );
  }

  const stack = stackOf(project);
  // Role and year share one line, joined only when both exist, so a project with
  // just a year does not render a stray separator.
  const source = sourceOf(project);
  const live = liveOf(project);
  const meta = [project.role, project.year, sourceLabelOf(project)].filter(Boolean).join(' · ');

  return (
    <PageShell>
      <JsonLd
        data={graph(
          projectSchema(project),
          breadcrumbSchema([
            ['Home', '/'],
            ['Work', '/projects'],
            [project.title, `/project/${project.id}`],
          ]),
        )}
      />

      <Link to="/projects" className="sketch-link sketch-detail-back sketch-enter">
        <ArrowLeft size={16} aria-hidden="true" /> All work
      </Link>

      {/* The card itself does not fade in: it holds this page's largest image,
          and an element that starts transparent is not eligible for the
          Largest Contentful Paint until it is visible. Its children animate
          instead, and the title only slides. */}
      <article className="sketch-detail-card">
        <p className="sketch-eyebrow sketch-enter">{project.tech}</p>

        <h1 className="sketch-detail-title sketch-enter sketch-enter--slide">{project.title}</h1>

        {meta && <p className="sketch-detail-meta sketch-enter sketch-enter--2">{meta}</p>}

        {/* The stack is pills rather than the card's slash-separated string: on a
            detail page each technology is a fact worth reading on its own. */}
        <ul className="sketch-stack-list sketch-enter sketch-enter--2">
          {stack.map((item) => (
            <li key={item} className="sketch-stack-item">{item}</li>
          ))}
        </ul>

        <div
          className="sketch-project-img-wrap sketch-detail-img-wrap"
          style={{ aspectRatio: `${project.width} / ${project.height}` }}
        >
          {imgError ? (
            <div className="sketch-img-placeholder">{project.title}</div>
          ) : (
            <img
              src={project.image}
              alt={`${project.title} preview`}
              className="sketch-project-img"
              width={project.width}
              height={project.height}
              fetchPriority="high"
              decoding="async"
              onError={() => setImgError(true)}
            />
          )}
        </div>

        <p className="sketch-detail-desc sketch-enter sketch-enter--4">{project.desc}</p>

        {project.highlights?.length > 0 && (
          <section className="sketch-case-block sketch-enter sketch-enter--4">
            <h2 className="sketch-case-title">What's in it</h2>
            <ul className="sketch-highlights">
              {project.highlights.map((item) => (
                <li key={item}>{inline(item)}</li>
              ))}
            </ul>
          </section>
        )}

        <CaseSection title="The problem" body={project.problem} delay={5} />
        <CaseSection title="The approach" body={project.approach} delay={5} />
        <CaseSection title="The outcome" body={project.outcome} delay={5} />

        <div className="sketch-detail-cta sketch-enter sketch-enter--6">
          {live && (
            <a href={live} target="_blank" rel="noreferrer" className="sketch-btn">
              Visit live site <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          )}
          {source && (
            <a
              href={source}
              target="_blank"
              rel="noreferrer"
              className={live ? 'sketch-btn sketch-btn--quiet' : 'sketch-btn'}
            >
              <FaGithub size={18} aria-hidden="true" /> View source on GitHub
            </a>
          )}
        </div>
      </article>
    </PageShell>
  );
};

export default ProjectDetailPage;
