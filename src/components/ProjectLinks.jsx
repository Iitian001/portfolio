/** The outside links of a project, or the reason there are none. */
const ProjectLinks = ({ project }) => {
  const { link, linkType, source, status } = project;
  if (!link && !source) return status ? <p className="mb-project-status">{status}</p> : null;

  return (
    <div className="mb-actions">
      {link && (
        <a className="mb-btn mb-btn--yellow" href={link} target="_blank" rel="noreferrer">
          {linkType === 'github' ? 'View on GitHub' : 'Visit the live site'}
        </a>
      )}
      {source && (
        <a className="mb-btn mb-btn--line" href={source} target="_blank" rel="noreferrer">Read the code</a>
      )}
    </div>
  );
};

export default ProjectLinks;
