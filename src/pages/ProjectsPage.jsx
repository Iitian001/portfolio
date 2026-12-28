import { Link } from 'react-router-dom';
import { projects } from '../data/projects';
import PageShell from '../components/PageShell';
import PageHero from '../components/PageHero';
import ProjectShelf from '../components/ProjectShelf';
import JsonLd from '../components/JsonLd';
import { usePageTitle } from '../hooks/usePageTitle';
import { graph, projectListSchema, breadcrumbSchema } from '../lib/structuredData';

const ProjectsPage = () => {
  usePageTitle(
    'Work',
    `Projects by Shreyash Mishra: ${projects.map((project) => project.title).join(', ')}.`,
  );

  return (
    <PageShell>
      <JsonLd data={graph(projectListSchema(), breadcrumbSchema([['Home', '/'], ['Work', '/projects']]))} />
      <PageHero title="Work" subtitle="Open a box to see what is inside." />
      <section className="mb-band mb-work">
        <div className="mb-wrap">
          <ProjectShelf heading="h2" />
          <p className="mb-work-more">
            Looking for my contributions to AutoGPT and TurboLLM? They are under{' '}
            <Link to="/#open-source">open source</Link>.
          </p>
        </div>
      </section>
    </PageShell>
  );
};

export default ProjectsPage;
