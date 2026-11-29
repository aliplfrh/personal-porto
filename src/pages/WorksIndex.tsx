import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSiteContent } from '../content/SiteContentContext';
import { catalogGroups } from '../data/projectCatalog';
import { PROJECT_CATEGORIES } from '../types';

export default function WorksIndex() {
  const { content } = useSiteContent();
  const [params] = useSearchParams();
  const [preview, setPreview] = useState<string[]>([]);
  const category = PROJECT_CATEGORIES.find(c => c.value === params.get('field'));
  const filtered = content.projects.filter(p => !category || p.categories.includes(category.value));
  const groups = catalogGroups(filtered);
  const selected = params.get('collection');
  const members = selected ? groups.get(`collection:${selected}`) : undefined;
  const projects = members ?? filtered;
  const backdrop = preview[0] || projects[0]?.thumbnailImage || projects[0]?.thumbnail;
  const sections = [
    ...PROJECT_CATEGORIES.map(c => ({
      ...c, projects: projects.filter(p => p.categories.includes(c.value)),
    })),
    { value: '', label: 'Other work', projects: projects.filter(p => !p.categories.length) },
  ].filter(section => section.projects.length && (!category || section.value === category.value));

  return (
    <div className="works-page">
      <div className="works-bg" aria-hidden="true">
        {preview.length > 1 ? (
          <div className="works-bg-collage" data-count={preview.length}>
            {preview.map(src => <div key={src} style={{ backgroundImage: `url(${JSON.stringify(src)})` }} />)}
          </div>
        ) : backdrop && <div className="works-bg-image" style={{ backgroundImage: `url(${JSON.stringify(backdrop)})`, opacity: preview.length ? 1 : 0.18 }} />}
        <div className="works-bg-overlay" />
      </div>
      <header className="works-header">
        {(members || category) && <Link to="/portofolio" className="work-back" onClick={() => setPreview([])}><ArrowLeft size={16} /> All works</Link>}
        <h1>{members ? members[0].collection : 'Works'}</h1>
        <p>{members ? `${members.length} ${members.length === 1 ? 'project' : 'projects'} in this selection` : 'A collection of cinematic edits and visual identity projects.'}</p>
      </header>
      {sections.map(section => (
        <section className="works-section" key={section.value}>
          <h2>{section.label}</h2>
          <ul>
        {(members ? section.projects.map(p => [p]) : [...catalogGroups(section.projects).values()]).map(group => {
          const project = group[0];
          const collection = !members && group.length > 1 ? project.collection?.trim() : '';
          function showPreview() {
            const covers = group.map(p => p.thumbnailImage || p.thumbnail).filter(Boolean);
            setPreview([...new Set(covers)].slice(0, 6));
          }
          const query = new URLSearchParams();
          if (section.value) query.set('field', section.value);
          if (collection) query.set('collection', collection.toLowerCase());
          return (
            <li key={project.id}>
              <Link className="works-entry"
                to={collection ? `?${query}` : `/portofolio/${encodeURIComponent(project.id)}?${params}`}
                onFocus={showPreview} onBlur={() => setPreview([])}
                onMouseEnter={showPreview} onMouseLeave={() => setPreview([])}
                onClick={() => setPreview([])}>
                <strong>{collection || project.title}</strong>
                <span className="works-entry-meta">
                  <span>{collection ? 'Collection ↗' : project.client}</span>
                  <span>{collection ? `${group.length} projects` : project.year}</span>
                </span>
              </Link>
            </li>
          );
        })}
          </ul>
        </section>
      ))}
      {!sections.length && <p className="projects-empty">No works published yet.</p>}
    </div>
  );
}
