import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpenText, Briefcase, Check, ChevronRight, ExternalLink, FileText, FolderKanban, LayoutDashboard, LogOut, Menu, Plus, Save, Trash2, Wrench, X } from 'lucide-react';
import { useSiteContent } from '../content/SiteContentContext';
import { SiteContent, ExperienceEntry, ToolEntry } from '../content/types';
import { Project, ProjectCategory, PROJECT_CATEGORIES } from '../types';
import ImageUploadField from '../components/ImageUploadField';
import ProjectToolChecklist from '../components/ProjectToolChecklist';
import { projectTools } from '../data/projectCatalog';
import './Admin.css';

const SESSION_KEY = 'admin_session';

interface Session {
  token: string;
  expiresAt: number;
}

function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: Session = JSON.parse(raw);
    if (session.expiresAt < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

function emptyExperience(): ExperienceEntry {
  return { id: `exp-${Date.now()}`, date: '', title: '', subtitle: '', description: '' };
}

function emptyTool(): ToolEntry {
  return { name: '', iconUrl: '' };
}

function emptyProject(): Project {
  return {
    id: `project-${Date.now()}`,
    title: 'Untitled project',
    categories: [],
    thumbnail: '',
    description: '',
    tags: [],
    collection: '',
    tools: [],
    client: '',
    year: new Date().getFullYear(),
    role: '',
  };
}

const TABS = ['Dashboard', 'Hero', 'About', 'Experience', 'Tools', 'Projects', 'Resume'] as const;
type Tab = (typeof TABS)[number];
const TAB_ICONS = {
  Dashboard: LayoutDashboard,
  Hero: BookOpenText,
  About: FileText,
  Experience: Briefcase,
  Tools: Wrench,
  Projects: FolderKanban,
  Resume: FileText,
};

const TAB_DESCRIPTIONS: Record<Tab, string> = {
  Dashboard: 'Your portfolio at a glance.',
  Hero: 'Set the introduction visitors see first.',
  About: 'Tell your story in your own words.',
  Experience: 'Keep your work and education up to date.',
  Tools: 'Manage the creative tools shown on your site.',
  Projects: 'Curate the work featured in your portfolio.',
  Resume: 'Manage the PDF visitors can download.',
};

const Admin: React.FC = () => {
  const { content, loading, loadFailed, applySavedContent } = useSiteContent();
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [edits, setEdits] = useState<SiteContent | null>(null);
  const draft = edits ?? content;
  const saving = useRef(false);
  const [imageUploads, setImageUploads] = useState(0);
  const trackUpload = (started: boolean) => setImageUploads(count => count + (started ? 1 : -1));
  const setDraft = (update: React.SetStateAction<SiteContent>) => {
    setEdits(current => typeof update === 'function' ? update(current ?? content) : update);
  };
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [activeTab, setActiveTab] = useState<Tab>('Dashboard');
  const [navOpen, setNavOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeError, setResumeError] = useState('');

  useEffect(() => {
    if (!navOpen) return;
    // Wait for the mobile drawer to become visible before moving focus into it.
    const frame = requestAnimationFrame(() => sidebarRef.current?.querySelector<HTMLButtonElement>('.admin-nav-item')?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNavOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', onKeyDown); };
  }, [navOpen]);

  const closeNavigation = () => {
    setNavOpen(false);
    menuButtonRef.current?.focus();
  };

  const selectTab = (tab: Tab) => {
    setActiveTab(tab);
    setNavOpen(false);
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => titleRef.current?.focus());
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/.netlify/functions/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Login failed');
        return;
      }
      const newSession: Session = { token: data.token, expiresAt: data.expiresAt };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
      setSession(newSession);
    } catch {
      setLoginError('Could not reach the server. Try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
  };

  const handleSave = async () => {
    if (!session || !edits || saving.current || imageUploads || resumeUploading || loading || loadFailed) return;
    saving.current = true;
    setStatus('saving');
    try {
      const res = await fetch('/.netlify/functions/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify(draft),
      });
      if (!res.ok) {
        if (res.status === 401) {
          handleLogout();
          setLoginError('Session expired. Sign in again to save your edits.');
        }
        setStatus('error');
        return;
      }
      if ((await res.json()).ok !== true) throw new Error('Save not confirmed');
      applySavedContent(draft);
      setEdits(current => current === draft ? null : current);
      setStatus('saved');
    } catch {
      setStatus('error');
    } finally {
      saving.current = false;
    }
  };

  const handleResumeUpload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      setResumeError('Please choose a PDF file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeError('File must be under 5MB.');
      return;
    }
    setResumeError('');
    setResumeUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('key', 'resume');
      const res = await fetch('/.netlify/functions/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setResumeError(data.error || 'Upload failed.');
        return;
      }
      setDraft((d) => ({ ...d, resumeUrl: data.url }));
    } catch {
      setResumeError('Could not reach the server.');
    } finally {
      setResumeUploading(false);
    }
  };

  if (!session) {
    return (
      <main id="main" className="admin-page admin-auth-page" tabIndex={-1}>
        <div className="admin-login">
          <span className="admin-brand-mark" aria-hidden="true">a.</span>
          <p className="admin-login-kicker">PRIVATE WORKSPACE</p>
          <h1>Welcome back.</h1>
          <p className="admin-login-intro">Sign in to edit your portfolio.</p>
          <form onSubmit={handleLogin}>
            <label>
              Username
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </label>
            {loginError && <p className="admin-error" role="alert">{loginError}</p>}
            <button type="submit" className="admin-btn-primary" disabled={loggingIn}>
              {loggingIn ? 'Logging in…' : 'Log in'}
            </button>
          </form>
          <Link to="/" className="admin-back-link">← Back to portfolio</Link>
        </div>
      </main>
    );
  }

  if (loading || loadFailed) return (
    <main id="main" className="admin-page">
      {loading ? <p role="status">Loading portfolio…</p> : <>
        <p role="alert">Could not load your portfolio for editing.</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </>}
    </main>
  );

  const editingProject = draft.projects.find((p) => p.id === editingProjectId) || null;

  const updateEditingProject = (patch: Partial<Project>) => {
    setDraft(current => ({
      ...current,
      projects: current.projects.map((p) => (p.id === editingProjectId ? { ...p, ...patch } : p)),
    }));
  };

  const addProject = () => {
    const p = emptyProject();
    setDraft({ ...draft, projects: [p, ...draft.projects] });
    setEditingProjectId(p.id);
  };

  const deleteProject = (id: string) => {
    if (!window.confirm('Delete this project? This takes effect once you save changes.')) return;
    setDraft({ ...draft, projects: draft.projects.filter((p) => p.id !== id) });
    if (editingProjectId === id) setEditingProjectId(null);
  };

  return (
    <div className="admin-page admin-shell">
      {navOpen && <button type="button" className="admin-nav-scrim" aria-label="Close navigation" onClick={closeNavigation} />}
      <aside ref={sidebarRef} className="admin-sidebar" data-open={navOpen} aria-label="Admin navigation" onKeyDown={(event) => {
        if (!navOpen || event.key !== 'Tab' || !window.matchMedia('(max-width: 760px)').matches) return;
        const items = sidebarRef.current?.querySelectorAll<HTMLElement>('button, a[href]');
        if (!items?.length) return;
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus(); }
        else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus(); }
      }}>
        <div className="admin-sidebar-brand">
          <span className="admin-brand-mark" aria-hidden="true">a.</span>
          <span className="admin-brand-copy"><strong>aliplfrh</strong><small>PORTFOLIO STUDIO</small></span>
          <button type="button" className="admin-nav-close" aria-label="Close navigation" onClick={closeNavigation}><X size={18} /></button>
        </div>
        <nav id="admin-sidebar-nav" className="admin-nav" aria-label="Content sections">
          <span className="admin-nav-caption">WORKSPACE</span>
          {TABS.map((tab) => {
            const Icon = TAB_ICONS[tab];
            return (
              <button
                key={tab}
                type="button"
                className={`admin-nav-item ${activeTab === tab ? 'active' : ''}`}
                aria-current={activeTab === tab ? 'page' : undefined}
                onClick={() => selectTab(tab)}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{tab}</span>
                {tab === 'Projects' && <span className="admin-nav-count">{draft.projects.length}</span>}
              </button>
            );
          })}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to="/" className="admin-sidebar-link"><ExternalLink size={17} aria-hidden="true" /> View portfolio</Link>
          <button type="button" className="admin-sidebar-link" onClick={handleLogout}><LogOut size={17} aria-hidden="true" /> Log out</button>
        </div>
      </aside>

      <main id="main" className="admin-workspace" tabIndex={-1}>
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <button ref={menuButtonRef} type="button" className="admin-menu-trigger" aria-label="Open navigation" aria-expanded={navOpen} aria-controls="admin-sidebar-nav" onClick={() => setNavOpen(true)}><Menu size={20} /></button>
            <span className="admin-topbar-location">Workspace <span aria-hidden="true">/</span> <strong>{activeTab}</strong></span>
          </div>
          <div className="admin-topbar-actions">
            <span className={`admin-save-status ${status === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
              {imageUploads || resumeUploading ? 'Uploading…' : status === 'error' ? 'Save failed' : status === 'saving' ? null : edits ? 'Unsaved changes' : status === 'saved' ? <><Check size={15} aria-hidden="true" /> Saved</> : null}
            </span>
            <button type="button" className="admin-btn-primary" onClick={handleSave} disabled={!edits || status === 'saving' || imageUploads > 0 || resumeUploading}>
              <Save size={16} aria-hidden="true" /> {status === 'saving' ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </header>
        <div className="admin-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-overline">PORTFOLIO / ADMIN</span>
              <h1 ref={titleRef} tabIndex={-1}>{activeTab === 'Dashboard' ? 'Overview' : activeTab === 'Projects' && editingProject ? 'Edit project' : activeTab}</h1>
              <p>{activeTab === 'Projects' && editingProject ? editingProject.title : TAB_DESCRIPTIONS[activeTab]}</p>
            </div>
            {activeTab === 'Projects' && !editingProject && (
              <button type="button" className="admin-btn-ghost admin-add-action" onClick={addProject}><Plus size={16} aria-hidden="true" /> Add project</button>
            )}
          </div>
          {status === 'error' && <p className="admin-error admin-save-error" role="alert">Could not save. Check your connection and try again.</p>}

          {activeTab === 'Dashboard' && (
            <div className="admin-dashboard">
              <div className="admin-metrics" aria-label="Portfolio summary">
                {([
                  { label: 'Projects', value: draft.projects.length, icon: FolderKanban, tab: 'Projects' },
                  { label: 'Creative tools', value: draft.tools.length, icon: Wrench, tab: 'Tools' },
                  { label: 'Experience entries', value: draft.workExperiences.length + draft.studyExperiences.length, icon: Briefcase, tab: 'Experience' },
                  { label: 'Bio paragraphs', value: draft.about.bioParagraphs.length, icon: FileText, tab: 'About' },
                ] as const).map(({ label, value, icon: Icon, tab }) => (
                  <button type="button" key={label} className="admin-metric" onClick={() => selectTab(tab)}>
                    <span className="admin-metric-top"><span>{label}</span><Icon size={18} strokeWidth={1.7} aria-hidden="true" /></span>
                    <strong>{value}</strong>
                    <span className="admin-metric-link">Manage <ChevronRight size={14} aria-hidden="true" /></span>
                  </button>
                ))}
              </div>
              <div className="admin-dashboard-grid">
                <section className="admin-dashboard-panel" aria-labelledby="admin-projects-heading">
                  <div className="admin-panel-heading"><div><h2 id="admin-projects-heading">Your projects</h2><p>A quick look at your portfolio library.</p></div><button type="button" className="admin-text-action" onClick={() => selectTab('Projects')}>View all <ChevronRight size={16} aria-hidden="true" /></button></div>
                  {draft.projects.length ? (
                    <div className="admin-overview-projects">
                      {draft.projects.slice(0, 4).map((project) => (
                        <button type="button" key={project.id} className="admin-overview-project" onClick={() => { setEditingProjectId(project.id); selectTab('Projects'); }}>
                          <span className="admin-overview-thumb">{project.thumbnail && <img src={project.thumbnail} alt="" loading="lazy" />}</span>
                          <span className="admin-overview-project-copy"><strong>{project.title || 'Untitled project'}</strong><small>{project.categories.map((category) => PROJECT_CATEGORIES.find((item) => item.value === category)?.label).filter(Boolean).join(', ') || 'No category yet'}</small></span>
                          <ChevronRight size={16} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  ) : <p className="admin-empty-note">No projects yet. Add one from the Projects section.</p>}
                </section>
                <section className="admin-dashboard-panel admin-site-panel" aria-labelledby="admin-site-heading">
                  <div className="admin-panel-heading"><div><h2 id="admin-site-heading">Site content</h2><p>Everything you can edit, in one place.</p></div></div>
                  <div className="admin-site-preview"><span className="admin-site-preview-label">HERO INTRODUCTION</span><strong>{draft.hero.greeting || 'Add your greeting in Hero'}</strong><p>{draft.hero.status}</p></div>
                  <button type="button" className="admin-overview-link" onClick={() => selectTab('Hero')}><span>Edit introduction</span><ChevronRight size={16} aria-hidden="true" /></button>
                  <button type="button" className="admin-overview-link" onClick={() => selectTab('Resume')}><span>Manage resume</span><ChevronRight size={16} aria-hidden="true" /></button>
                </section>
              </div>
            </div>
          )}

      {activeTab === 'Hero' && (
        <section className="admin-section">
          <label>
            Greeting
            <input
              value={draft.hero.greeting}
              onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, greeting: e.target.value } })}
            />
          </label>
          <label>
            Status
            <input
              value={draft.hero.status}
              onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, status: e.target.value } })}
            />
          </label>
          <label>
            Bio
            <textarea
              rows={3}
              value={draft.hero.bio}
              onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, bio: e.target.value } })}
            />
          </label>
        </section>
      )}

      {activeTab === 'About' && (
        <section className="admin-section">
          <h2>Bio paragraphs</h2>
          {draft.about.bioParagraphs.map((p, i) => (
            <div className="admin-row" key={i}>
              <label>
                Paragraph {i + 1}
                <textarea
                  rows={3}
                  value={p}
                  onChange={(e) => {
                    const next = [...draft.about.bioParagraphs];
                    next[i] = e.target.value;
                    setDraft({ ...draft, about: { bioParagraphs: next } });
                  }}
                />
              </label>
              <button
                className="admin-btn-remove"
                onClick={() => {
                  const next = draft.about.bioParagraphs.filter((_, idx) => idx !== i);
                  setDraft({ ...draft, about: { bioParagraphs: next } });
                }}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            className="admin-btn-add"
            onClick={() => setDraft({ ...draft, about: { bioParagraphs: [...draft.about.bioParagraphs, ''] } })}
          >
            + Add paragraph
          </button>
        </section>
      )}

      {activeTab === 'Experience' && (
        <>
          {([
            { key: 'workExperiences', label: 'Organization' },
            { key: 'studyExperiences', label: 'Studies' },
          ] as const).map(({ key, label }) => (
            <section className="admin-section" key={key}>
              <h2>{label}</h2>
              {draft[key].map((item, i) => (
                <div className="admin-card" key={item.id}>
                  <label>
                    Title
                    <input
                      value={item.title}
                      onChange={(e) => {
                        const next = [...draft[key]];
                        next[i] = { ...next[i], title: e.target.value };
                        setDraft({ ...draft, [key]: next });
                      }}
                    />
                  </label>
                  <label>
                    Subtitle
                    <input
                      value={item.subtitle}
                      onChange={(e) => {
                        const next = [...draft[key]];
                        next[i] = { ...next[i], subtitle: e.target.value };
                        setDraft({ ...draft, [key]: next });
                      }}
                    />
                  </label>
                  <label>
                    Date
                    <input
                      value={item.date}
                      onChange={(e) => {
                        const next = [...draft[key]];
                        next[i] = { ...next[i], date: e.target.value };
                        setDraft({ ...draft, [key]: next });
                      }}
                    />
                  </label>
                  <label>
                    Description (optional)
                    <textarea
                      rows={2}
                      value={item.description || ''}
                      onChange={(e) => {
                        const next = [...draft[key]];
                        next[i] = { ...next[i], description: e.target.value };
                        setDraft({ ...draft, [key]: next });
                      }}
                    />
                  </label>
                  <ImageUploadField
                    onUploading={trackUpload}
                    label={key === 'studyExperiences' ? 'University logo' : 'Organization logo'}
                    value={item.logoSrc || ''}
                    onChange={(url) => {
                      setDraft(current => ({
                        ...current,
                        [key]: current[key].map(entry => entry.id === item.id ? { ...entry, logoSrc: url } : entry),
                      }));
                    }}
                    token={session.token}
                  />
                  <button
                    className="admin-btn-remove"
                    onClick={() => setDraft({ ...draft, [key]: draft[key].filter((_, idx) => idx !== i) })}
                  >
                    Remove entry
                  </button>
                </div>
              ))}
              <button
                className="admin-btn-add"
                onClick={() => setDraft({ ...draft, [key]: [...draft[key], emptyExperience()] })}
              >
                + Add entry
              </button>
            </section>
          ))}
        </>
      )}

      {activeTab === 'Tools' && (
        <section className="admin-section">
          {draft.tools.map((tool, i) => (
            <div className="admin-row" key={i}>
              <label>
                Tool name
                <input
                  value={tool.name}
                  onChange={(e) => {
                    const next = [...draft.tools];
                    next[i] = { ...next[i], name: e.target.value };
                    setDraft({ ...draft, tools: next });
                  }}
                />
              </label>
              <label>
                Icon URL
                <input
                  value={tool.iconUrl}
                  onChange={(e) => {
                    const next = [...draft.tools];
                    next[i] = { ...next[i], iconUrl: e.target.value };
                    setDraft({ ...draft, tools: next });
                  }}
                />
              </label>
              <button
                className="admin-btn-remove"
                onClick={() => setDraft({ ...draft, tools: draft.tools.filter((_, idx) => idx !== i) })}
              >
                Remove
              </button>
            </div>
          ))}
          <button className="admin-btn-add" onClick={() => setDraft({ ...draft, tools: [...draft.tools, emptyTool()] })}>
            + Add tool
          </button>
        </section>
      )}

      {activeTab === 'Projects' && !editingProject && (
        <section className="admin-section">
          <div className="admin-project-list">
            {draft.projects.map((project) => (
              <div key={project.id} className="admin-project-row">
                <button type="button" className="admin-project-row-open" onClick={() => setEditingProjectId(project.id)} aria-label={`Edit ${project.title || 'Untitled project'}`}>
                  <span className="admin-project-row-thumb">
                    {project.thumbnail && <img src={project.thumbnail} alt="" loading="lazy" />}
                  </span>
                  <span className="admin-project-row-info">
                    <span className="admin-project-row-title">{project.title || 'Untitled project'}</span>
                    <span className="admin-project-row-meta">
                      {project.categories
                        .map((c) => PROJECT_CATEGORIES.find((pc) => pc.value === c)?.label)
                        .filter(Boolean)
                        .join(', ') || 'No category yet'}
                      {' · '}
                      {project.year}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="admin-project-row-delete"
                  onClick={() => deleteProject(project.id)}
                  aria-label={`Delete ${project.title}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
            {draft.projects.length === 0 && <p className="admin-empty-note">No projects yet.</p>}
          </div>
        </section>
      )}

      {activeTab === 'Projects' && editingProject && (
        <section className="admin-section">
          <button className="admin-back-link admin-back-btn" onClick={() => setEditingProjectId(null)}>
            ← Back to all projects
          </button>

          <div className="admin-card">
            <label>
              Title
              <input
                value={editingProject.title}
                onChange={(e) => updateEditingProject({ title: e.target.value })}
              />
            </label>

            <fieldset className="admin-fieldset">
              <legend>Categories (select all that apply)</legend>
              <div className="admin-checkbox-group">
                {PROJECT_CATEGORIES.map(({ value, label }) => (
                  <label key={value} className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={editingProject.categories.includes(value)}
                      onChange={(e) => {
                        const categories: ProjectCategory[] = e.target.checked
                          ? [...editingProject.categories, value]
                          : editingProject.categories.filter((c) => c !== value);
                        updateEditingProject({ categories });
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label>
              Description (2–3 short sentences)
              <textarea
                rows={3}
                value={editingProject.description}
                onChange={(e) => updateEditingProject({ description: e.target.value })}
              />
            </label>

            <label>
              Collection (optional)
              <input list="project-collections" placeholder="e.g. APATTE62"
                value={editingProject.collection ?? ''}
                onChange={(e) => updateEditingProject({ collection: e.target.value })} />
              <datalist id="project-collections">
                {[...new Set(draft.projects.map(p => p.collection?.trim()).filter(Boolean))].map(name =>
                  <option key={name} value={name} />
                )}
              </datalist>
            </label>
            <ProjectToolChecklist
              key={editingProject.id}
              catalog={draft.tools}
              selected={projectTools(editingProject)}
              onChange={tools => updateEditingProject({ tools })}
            />
            <label>
              Project link (optional)
              <input type="url" placeholder="https://" value={editingProject.projectUrl ?? ''}
                onChange={(e) => updateEditingProject({ projectUrl: e.target.value })} />
            </label>
            <label>
              Tags (comma separated)
              <input
                value={editingProject.tags.join(', ')}
                onChange={(e) =>
                  updateEditingProject({ tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })
                }
              />
            </label>

            <label>
              Client
              <input
                value={editingProject.client || ''}
                onChange={(e) => updateEditingProject({ client: e.target.value })}
              />
            </label>

            <label>
              Year
              <input
                value={String(editingProject.year)}
                onChange={(e) => updateEditingProject({ year: e.target.value })}
              />
            </label>

            <label>
              Role
              <input
                value={editingProject.role}
                onChange={(e) => updateEditingProject({ role: e.target.value })}
              />
            </label>

            <ImageUploadField
              onUploading={trackUpload}
              label="Thumbnail"
              value={editingProject.thumbnail}
              onChange={(url) => updateEditingProject({ thumbnail: url, thumbnailImage: url })}
              token={session.token}
            />

            <button className="admin-btn-remove admin-btn-delete-project" onClick={() => deleteProject(editingProject.id)}>
              Delete this project
            </button>
          </div>

          <button className="admin-back-link admin-back-btn" onClick={() => setEditingProjectId(null)}>
            ← Back to all projects
          </button>
        </section>
      )}

      {activeTab === 'Resume' && (
        <section className="admin-section">
          <div className="admin-card">
            <p className="admin-resume-current">
              Current resume:{' '}
              <a href={draft.resumeUrl} target="_blank" rel="noopener noreferrer">
                {draft.resumeUrl}
              </a>
            </p>
            <input
              id="resume-upload-input"
              type="file"
              accept="application/pdf"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleResumeUpload(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="admin-btn-ghost"
              disabled={resumeUploading}
              onClick={() => document.getElementById('resume-upload-input')?.click()}
            >
              {resumeUploading ? 'Uploading…' : 'Replace resume PDF'}
            </button>
            {resumeError && <p className="admin-error">{resumeError}</p>}
          </div>
        </section>
      )}

        </div>
      </main>
    </div>
  );
};

export default Admin;
