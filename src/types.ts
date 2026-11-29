export type ProjectCategory = 'graphic-design' | 'video-editing' | 'videographer' | 'web-development';

export const PROJECT_CATEGORIES: { value: ProjectCategory; label: string }[] = [
  { value: 'graphic-design', label: 'Visual Design' },
  { value: 'video-editing', label: 'Video Editing' },
  { value: 'videographer', label: 'Videography' },
  { value: 'web-development', label: 'Web Development' },
];

export interface Project {
  id: string;
  title: string;
  categories: ProjectCategory[];
  thumbnail: string;
  description: string;
  tags: string[];
  collection?: string;
  tools?: string[];
  projectUrl?: string;
  videoUrl?: string;
  videoType?: 'youtube' | 'vimeo';
  streamableId?: string;
  thumbnailImage?: string;
  images?: string[];
  client?: string;
  year: number | string;
  role: string;
}
