import { Link } from 'react-router-dom';
import ProjectBox from './ProjectBox';
import { projects as all } from '../data/projects';

/** A grid of matchboxes. The whole card is one link; the drawer slides open on
    hover and on keyboard focus. */
const ProjectShelf = ({ projects = all, heading: Heading = 'h3' }) => (
  <ul className="mb-shelf">
    {projects.map((project) => (
      <li key={project.id}>
        <Link to={`/project/${project.id}`} className="mb-shelf-item">
          <ProjectBox project={project} />
          <Heading className="mb-shelf-title">{project.title}</Heading>
          <p className="mb-shelf-kind">{project.kind}</p>
          <p>{project.desc}</p>
        </Link>
      </li>
    ))}
  </ul>
);

export default ProjectShelf;
