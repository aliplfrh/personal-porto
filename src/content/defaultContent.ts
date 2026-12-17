import { SiteContent } from './types';
import { projects } from '../data/projects';

export const defaultContent: SiteContent = {
  resumeUrl: '/resume.pdf',
  hero: {
    greeting: "Hey, I'm Alief",
    status: 'Available for work',
    bio: "I'm a Visual Artist specializing in cinematic video editing and expressive design. Weaving together the art of video editing and graphic design, crafting cinematic experiences that stir emotion and leave a lasting impression.",
  },
  about: {
    bioParagraphs: [
      "I'm a Visual Artist specializing in cinematic video editing and expressive design. With 3+ years of experience, I craft emotionally rich content that connects, inspires, and leaves a lasting impression.",
      'My work centers on cinematic editing, expressive color grading, and building cohesive visual identities across mediums.',
    ],
  },
  workExperiences: [
    {
      id: 'work1',
      date: 'Sep 2025 – Present',
      title: 'Apatte62 Brawijaya',
      subtitle: 'Creative Media Branding',
      description: 'I edit videos, design competition posters and manage social content for the university’s energy-efficient vehicle team. My work helped the team increase brand exposure and sponsor engagement by over 70%.',
    },
    {
      id: 'work2',
      date: 'Sep 2024 – Sep 2025',
      title: 'Nol Derajat Film',
      subtitle: 'Video Editor & Graphic Designer · Public Relations',
      description: 'I edited and color graded short videos about filmmaking, including a reel on brainstorming for film. I also designed posters for other teams in the film community.',
    },
  ],
  studyExperiences: [
    {
      id: 'study1',
      date: 'Aug 2024 – Jun 2028 (expected)',
      title: 'Universitas Brawijaya',
      subtitle: 'Bachelor of Animal Science',
      description: 'Alongside my degree, I edit films and design campaign visuals for student organizations. My short film work earned first place at CINEMENTAL 2025.',
    },
    {
      id: 'study2',
      date: 'Jul 2021 – May 2024',
      title: 'SMAN 1 Srengat',
      subtitle: 'Natural Sciences',
      description: 'I won first place in the school’s 2023 anniversary short film competition.',
    },
  ],
  tools: [
    { name: 'Premiere Pro', iconUrl: 'https://www.adobe.com/content/dam/cc/icons/premiere.svg' },
    { name: 'DaVinci Resolve', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/90/DaVinci_Resolve_17_logo.svg' },
    { name: 'Affinity Designer', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/48/Logo_AffinityDesigner.svg' },
    { name: 'Affinity Photo', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/59/Logo_AffinityPhoto.svg' },
    { name: 'Figma', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Figma-logo.svg' },
    { name: 'Canva', iconUrl: 'https://upload.wikimedia.org/wikipedia/en/b/bb/Canva_Logo.svg' },
    { name: 'CapCut', iconUrl: 'https://upload.wikimedia.org/wikipedia/en/a/a0/Capcut-logo.svg' },
  ],
  projects,
};
