import { useParams, Link } from 'react-router-dom';
import { getProject, projects } from '../data/projects';
import PageShell from '../components/PageShell';
import PageHero from '../components/PageHero';
import ProjectBox from '../components/ProjectBox';
import ProjectLinks from '../components/ProjectLinks';
import ProjectShelf from '../components/ProjectShelf';
import JsonLd from '../components/JsonLd';
import { usePageTitle } from '../hooks/usePageTitle';
import { graph, projectSchema, breadcrumbSchema } from '../lib/structuredData';

/** Prose parts of a case study, in reading order. Absent ones are skipped. */
const PROSE = [
  ['problem', 'The problem'],
  ['approach', 'The approach'],
  ['outcome', 'The outcome'],
];

const ProjectDetailPage = () => {
  const { id } = useParams();
  const project = getProject(id);

  // An unknown :id is a dead URL, not a page worth indexing.
  usePageTitle(project ? project.title : 'Project Not Found', project?.desc, { noindex: !project });

  if (!project) {
    return (
      <PageShell>
        <PageHero title="This box is empty" subtitle={<>There is no project called &ldquo;{id}&rdquo; here.</>}>
          <Link to="/projects" className="mb-btn mb-btn--yellow">See all work</Link>
        </PageHero>
      </PageShell>
    );
  }

  const meta = [project.role, project.year].filter(Boolean).join(', ');
  const prose = PROSE.filter(([key]) => project[key]);

  return (
    <PageShell>
      <JsonLd
        data={graph(
          projectSchema(project),
          breadcrumbSchema([['Home', '/'], ['Work', '/projects'], [project.title, `/project/${project.id}`]]),
        )}
      />

      <section className="mb-band mb-page-hero">
        <div className="mb-wrap mb-detail-head">
          <div>
            <Link to="/projects" className="mb-link">All work</Link>
            <h1>{project.title}</h1>
            <p className="mb-hero-role">{project.kind}</p>
            <p className="mb-lead">{project.desc}</p>
            {meta && <p>{meta}</p>}
            <ProjectLinks project={project} />
          </div>
          <ProjectBox project={project} />
        </div>
      </section>

      <section className="mb-band mb-paper">
        <div className="mb-wrap mb-detail-body">
          {project.image && (
            <img
              className="mb-detail-shot"
              src={project.image}
              alt={`Screenshot of ${project.title}`}
              width={project.width}
              height={project.height}
              fetchPriority="high"
              decoding="async"
            />
          )}
          <div className="mb-detail-cols">
            {project.highlights?.length > 0 && (
              <div>
                <h2>What is in the box</h2>
                <ul className="mb-highlights">
                  {project.highlights.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            )}
            <div>
              <h2>Made with</h2>
              <ul className="mb-stack">
                {project.stack.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
          {prose.map(([key, title]) => (
            <div key={key} className="mb-prose">
              <h2>{title}</h2>
              <p>{project[key]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-band mb-work">
        <div className="mb-wrap">
          <h2>More work</h2>
          <ProjectShelf projects={projects.filter((other) => other.id !== project.id)} />
        </div>
      </section>
    </PageShell>
  );
};

export default ProjectDetailPage;
