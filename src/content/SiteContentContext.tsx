import React, { createContext, useContext, useEffect, useState } from 'react';
import { SiteContent } from './types';
import { defaultContent } from './defaultContent';
import { Project } from '../types';

// Older saved content (from before multi-category support) has a single
// `category: 'video' | 'graphic'` field instead of `categories: ProjectCategory[]`.
// Backfill it on read so existing saved projects keep working without a manual re-save.
function normalizeProject(project: Project & { category?: 'video' | 'graphic' }): Project {
  const fallback = project.category === 'graphic' ? 'graphic-design' : 'video-editing';
  const client = project.client?.trim() || '';
  const legacyCollection = /^apatte\s*62\b/i.test(client) ? 'APATTE62'
    : /^nol derajat film$/i.test(client) ? 'Nol Derajat Film' : '';
  return {
    ...project,
    categories: Array.isArray(project.categories) ? project.categories : [fallback],
    collection: project.collection ?? legacyCollection,
  };
}

function normalizeContent(data: Partial<SiteContent>): Partial<SiteContent> {
  if (!Array.isArray(data.projects)) return data;
  return { ...data, projects: data.projects.map(normalizeProject) };
}

interface SiteContentContextValue {
  content: SiteContent;
  loading: boolean;
  loadFailed: boolean;
  applySavedContent: (saved: SiteContent) => void;
}

const SiteContentContext = createContext<SiteContentContextValue>({
  content: defaultContent,
  loading: false,
  loadFailed: false,
  applySavedContent: () => {},
});

export const useSiteContent = () => useContext(SiteContentContext);

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<SiteContent>(defaultContent);
  const [loading, setLoading] = useState(true);

  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/.netlify/functions/content', { signal: controller.signal, cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error('Content unavailable');
        return res.json();
      })
      .then((data) => {
        if (!controller.signal.aborted && data && typeof data === 'object') {
          const normalized = normalizeContent(data);
          // Merge over defaults so any field missing from a saved edit still falls back cleanly.
          setContent((prev) => ({ ...defaultContent, ...prev, ...normalized }));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  return (
    <SiteContentContext.Provider value={{ content, loading, loadFailed, applySavedContent: setContent }}>
      {children}
    </SiteContentContext.Provider>
  );
};
