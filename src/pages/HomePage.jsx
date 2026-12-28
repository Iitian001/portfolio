import { Link } from 'react-router-dom';
import PageShell from '../components/PageShell';
import HeroBox from '../components/HeroBox';
import ProjectShelf from '../components/ProjectShelf';
import OpenSource from '../components/OpenSource';
import SkillsBoard from '../components/SkillsBoard';
import ContactForm from '../components/ContactForm';
import { site } from '../data/site';
import { certificates } from '../data/certificates';
import { usePageTitle } from '../hooks/usePageTitle';

const HomePage = () => {
  usePageTitle(null);

  return (
    <PageShell>
      <section className="mb-hero">
        <div className="mb-wrap mb-hero-grid">
          <div className="mb-hero-text">
            <h1>{site.fullName}</h1>
            <p className="mb-hero-role">{site.role}</p>
            <p className="mb-lead">
              I build web apps and the AI inside them: an image studio, a library of living
              interfaces, and an assistant that runs on your own PC.
            </p>
            <div className="mb-actions">
              <Link to="/#work" className="mb-btn mb-btn--yellow">See my work</Link>
              <Link to="/#contact" className="mb-btn mb-btn--line">Get in touch</Link>
            </div>
            <p className="mb-hero-status">Available for freelance work and new opportunities.</p>
          </div>
          <HeroBox />
        </div>
      </section>

      <section id="work" className="mb-band mb-work">
        <div className="mb-wrap">
          <div className="mb-section-head">
            <h2>Work</h2>
            <p>Four things I have made. Three are live and one is still in development.</p>
          </div>
          <ProjectShelf />
        </div>
      </section>

      <OpenSource />

      <section id="about" className="mb-band mb-about">
        <div className="mb-wrap">
          <div className="mb-about-grid">
            <div>
              <h2>About me</h2>
              <p className="mb-lead">
                I am a full stack developer and AI engineer working from {site.location}. I work on both
                halves of an AI product: the interface people touch, and the models, data and
                automation behind it.
              </p>
              <p>
                When I am not shipping, I am usually trying out new AI architectures or refining my design
                system.
              </p>
            </div>
            <div className="mb-certs-list">
              <h3>Certificates</h3>
              <ul>
                {certificates.map((cert) => (
                  <li key={cert.title}><strong>{cert.title}</strong> <span>{cert.issuer}</span></li>
                ))}
              </ul>
              <Link className="mb-link" to="/certificates">View the certificates</Link>
            </div>
          </div>

          <div id="skills" className="mb-skills">
            <h2>What I work with</h2>
            <SkillsBoard />
          </div>
        </div>
      </section>

      <section id="contact" className="mb-contact">
        <div className="mb-striker" aria-hidden="true" />
        <div className="mb-band">
          <div className="mb-wrap mb-contact-grid">
            <div>
              <h2>Write to me</h2>
              <p className="mb-lead">
                Have a project, a role or a question? Send a message here, or email{' '}
                <a href={`mailto:${site.email}`}>{site.email}</a>.
              </p>
            </div>
            <ContactForm />
          </div>
        </div>
      </section>
    </PageShell>
  );
};

export default HomePage;
