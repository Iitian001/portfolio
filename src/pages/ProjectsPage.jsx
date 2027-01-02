import { projects } from '../data/projects';
import PageShell from '../components/PageShell';
import PageHero from '../components/PageHero';
import ProjectRow from '../components/ProjectRow';
import JsonLd from '../components/JsonLd';
import { usePageTitle } from '../hooks/usePageTitle';
import { graph, projectListSchema, breadcrumbSchema } from '../lib/structuredData';

const ProjectsPage = () => {
  usePageTitle(
    'Work',
    'Projects by Shreyash Mishra: a desktop AI assistant, a living UI library, agent skills and AI products. All open source or live.',
  );

  return (
    <PageShell>
      {/* The list schema is what lets a crawler treat these as one body of work
          by one person, rather than unrelated pages that happen to link to each
          other. */}
      <JsonLd
        data={graph(
          projectListSchema(),
          breadcrumbSchema([['Home', '/'], ['Work', '/projects']]),
        )}
      />

      <PageHero
        eyebrow={`Work / ${projects.length} projects`}
        title="Things I've built"
        subtitle="Every project here can be checked: the source is public, the product is live, or both."
      />

      <div className="sketch-work-list" id="work">
        {projects.map((project, index) => (
          // The first row is above the fold on most screens, so its image loads
          // eagerly; the rest wait until they are near the viewport.
          <ProjectRow key={project.id} project={project} index={index} eager={index === 0} as="h2" />
        ))}
      </div>
    </PageShell>
  );
};

export default ProjectsPage;
