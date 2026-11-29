import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { useSiteContent } from '../content/SiteContentContext';
import { projectTools } from '../data/projectCatalog';
import { PROJECT_CATEGORIES } from '../types';

export default function WorkDetail() {
  const { slug } = useParams();
  const { search } = useLocation();
  const { content, loading } = useSiteContent();
  const projects = content.projects;
  const index = projects.findIndex(p => p.id === slug);
  const project = projects[index];
  if (!project) return loading ? <p role="status">Loading project…</p> : <Navigate to="/portofolio" replace />;

  const tools = projectTools(project);
  const cover = project.thumbnailImage || project.thumbnail;
  const video = project.streamableId ? `https://streamable.com/${encodeURIComponent(project.streamableId)}` : project.videoUrl;
  const facts = [
    ['Client', project.client], ['Role', project.role], ['Year', project.year],
    ['Discipline', PROJECT_CATEGORIES.filter(c => project.categories.includes(c.value)).map(c => c.label).join(' · ')],
  ];
  const links = [['Watch video', video], ['View project', project.projectUrl]];
  const previous = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];
  return (
    <article className="work-page">
      <div className="works-bg" aria-hidden="true">
        <div className="works-bg-image" style={{ backgroundImage: `url(${JSON.stringify(cover)})` }} />
        <div className="works-bg-overlay" />
      </div>
      <Link to={`/portofolio${search}`} className="work-back"><ArrowLeft size={16} /> Back to works</Link>
      <header className="work-intro">
        <h1>{project.title}</h1>
        {project.description && <p>{project.description}</p>}
      </header>
      <div className="work-body">
        <div className="work-hero"><img src={cover} alt={project.title} /></div>
        <aside className="work-info" aria-label="Project details">
          <dl>{facts.map(([label, value]) => value ? (
            <div key={label} className="work-info-row"><dt>{label}</dt><dd>{value}</dd></div>
          ) : null)}</dl>
          {tools.length > 0 && <div className="work-block">
            <h2>Tools / stack</h2>
            <div className="project-tags">{tools.map((tool, i) => <span key={i} className="project-tag">{tool}</span>)}</div>
          </div>}
          {links.map(([label, url]) => url && /^https?:\/\//i.test(url) && (
            <a key={label} className="work-watch-link" href={url} target="_blank" rel="noopener noreferrer">
              {label} <ExternalLink size={15} />
            </a>
          ))}
        </aside>
      </div>
      {!!project.images?.length && <section className="work-block">
        <h2>Gallery</h2>
        <div className="work-gallery">{project.images.map((image, i) =>
          <img key={i} src={image} alt={`${project.title}, image ${i + 1}`} loading="lazy" />
        )}</div>
      </section>}
      {projects.length > 1 && <nav className="work-nav" aria-label="More works">
        <Link className="work-nav-link work-nav-prev" to={`/portofolio/${encodeURIComponent(previous.id)}`}><ArrowLeft size={16} /><div><span className="work-nav-label">Previous</span>{previous.title}</div></Link>
        <Link className="work-nav-link work-nav-next" to={`/portofolio/${encodeURIComponent(next.id)}`}><div><span className="work-nav-label">Next</span>{next.title}</div><ArrowRight size={16} /></Link>
      </nav>}
    </article>
  );
}
