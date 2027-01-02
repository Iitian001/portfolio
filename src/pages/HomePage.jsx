import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import PageShell from '../components/PageShell';
import ContactForm from '../components/ContactForm';
import SectionTitle from '../components/SectionTitle';
import Reveal from '../components/Reveal';
import SkillsBoard from '../components/SkillsBoard';
import ProjectRow from '../components/ProjectRow';
import MergeLedger from '../components/MergeLedger';
import { site } from '../data/site';
import { projects, FEATURED_COUNT } from '../data/projects';
import { certificates } from '../data/certificates';
import { mergedPulls, pullsFor, upstreams } from '../data/openSource';
import { usePageTitle } from '../hooks/usePageTitle';

const HomePage = () => {
  usePageTitle(null);

  const merged = mergedPulls();
  const featured = projects.slice(0, FEATURED_COUNT);

  return (
    <PageShell>
      {/* The hero is above the fold, so it enters on plain CSS delays rather
          than through an observer — nothing here waits on JavaScript. The h1
          slides without fading and the portrait does not animate at all,
          because one of the two is the Largest Contentful Paint element. */}
      <section className="sketch-hero">
        <div className="sketch-hero-text">
          {/* Read from site.js rather than repeated here: this exact string also
              appears in the page title, the OG tags and the Person schema. */}
          <p className="sketch-eyebrow sketch-enter">
            {site.fullName} <span aria-hidden="true">/</span> {site.role}
          </p>

          <h1 className="sketch-title sketch-enter sketch-enter--slide">
            I build AI products, and fix the <em>open-source</em> tools beneath them.
          </h1>

          <p className="sketch-description sketch-enter sketch-enter--2">
            {merged.length} pull requests merged into AutoGPT and TurboLLM. Maker of Jarvis, a desktop
            assistant that works your real screen, and ui.artbloom, a living library of interfaces.
          </p>

          <div className="sketch-hero-actions sketch-enter sketch-enter--3">
            <Link to="/projects" className="sketch-btn">
              See the work <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/open-source" className="sketch-btn sketch-btn--quiet">
              Read the merge log
            </Link>
          </div>

          <dl className="sketch-hero-stats sketch-enter sketch-enter--4">
            <div>
              <dt>Merged upstream</dt>
              <dd>{merged.length}</dd>
            </div>
            <div>
              <dt>Projects shipped</dt>
              <dd>{projects.length}</dd>
            </div>
            <div>
              <dt>Certifications</dt>
              <dd><Link to="/certificates">{certificates.length}</Link></dd>
            </div>
          </dl>
        </div>

        <figure className="sketch-hero-visual">
          <div className="sketch-avatar-frame">
            <img
              src={site.portrait}
              srcSet={`${site.portraitSmall} 560w, ${site.portrait} 960w`}
              sizes="(max-width: 900px) 88vw, 440px"
              alt="Shreyash Mishra seated in an armchair, in a navy shirt, hands clasped"
              className="sketch-avatar"
              width="960"
              height="1442"
              fetchPriority="high"
              decoding="sync"
            />
          </div>
          <figcaption className="sketch-hero-caption">
            <span>{site.fullName}</span>
            <span>{site.location}</span>
          </figcaption>
        </figure>
      </section>

      {/* Selected work */}
      <section id="work" className="sketch-section">
        <SectionTitle
          index="01"
          lede="Every project here can be checked: the source is public, the product is live, or both."
        >
          Selected work
        </SectionTitle>

        <div className="sketch-work-list">
          {featured.map((project, index) => (
            <ProjectRow key={project.id} project={project} index={index} />
          ))}
        </div>

        <Reveal className="sketch-section-more">
          <Link to="/projects" className="sketch-btn sketch-btn--quiet">
            All {projects.length} projects <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </Reveal>
      </section>

      {/* Open source */}
      <section id="open-source" className="sketch-section">
        <SectionTitle
          index="02"
          lede="Every pull request of mine merged into AutoGPT and TurboLLM, newest first. Each row opens the pull request itself."
        >
          Open source, merged
        </SectionTitle>

        <Reveal className="sketch-upstreams">
          {upstreams.map((upstream) => (
            <a
              key={upstream.id}
              className="sketch-upstream"
              href={`https://github.com/${upstream.repo}`}
              target="_blank"
              rel="noreferrer"
            >
              <span className="sketch-upstream-count">{pullsFor(upstream.id).length}</span>
              <span className="sketch-upstream-name">
                merged into {upstream.name} <ArrowUpRight size={16} aria-hidden="true" />
              </span>
              <span className="sketch-upstream-about">{upstream.about}</span>
            </a>
          ))}
        </Reveal>

        <MergeLedger pulls={merged} />

        <Reveal className="sketch-section-more">
          <Link to="/open-source" className="sketch-btn sketch-btn--quiet">
            What each one changed <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </Reveal>
      </section>

      {/* About */}
      <section id="about" className="sketch-section">
        <SectionTitle index="03">About</SectionTitle>

        <div className="sketch-about-grid">
          <Reveal className="sketch-about-bio">
            <p>
              I'm Shreyash, a full-stack developer and AI engineer. I build web applications and
              intelligent systems end to end: the interface, the API, the model calls and the
              automation around them.
            </p>
            <p>
              Most of what I make is about putting AI to work on real things: an assistant that
              drives an actual desktop, agent skills that raise the floor on design, tools for
              running models on your own machine. When something upstream is broken, I read the
              code and send the fix.
            </p>
          </Reveal>

          <Reveal as="dl" className="sketch-fast-facts" delay={120}>
            <div className="sketch-fact">
              <dt>Based in</dt>
              <dd>{site.location}</dd>
            </div>
            <div className="sketch-fact">
              <dt>Focus</dt>
              <dd>Full stack &amp; AI</dd>
            </div>
            <div className="sketch-fact">
              <dt>Status</dt>
              <dd>Open to freelance work and new roles</dd>
            </div>
            <div className="sketch-fact">
              <dt>Email</dt>
              <dd><a className="sketch-contact-link" href={`mailto:${site.email}`}>{site.email}</a></dd>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Skills */}
      {/* The list itself lives in SkillsBoard, which is also where it may be
          handed over to a physics engine. The section stays here so the anchor
          and the heading are the page's, not the enhancement's. */}
      <section id="skills" className="sketch-section">
        <SectionTitle index="04" lede="On a wide screen with a mouse, these can be picked up and thrown.">
          Toolkit
        </SectionTitle>
        <SkillsBoard />
      </section>

      {/* Contact */}
      <section id="contact" className="sketch-section">
        <SectionTitle index="05">Get in touch</SectionTitle>
        <ContactForm />
      </section>
    </PageShell>
  );
};

export default HomePage;
