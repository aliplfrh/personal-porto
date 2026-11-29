import type { Project } from '../types';

// Older records mix disciplines and software in tags. Explicit tools win,
// including an empty list when the editor intentionally removes them.
export function projectTools(project: Project) {
  return project.tools ?? project.tags.filter(tag =>
    /^(?:canva|figma|(?:adobe )?premiere pro|davinci resolve|capcut|affinity (photo|designer))$/i.test(tag)
  );
}

export function catalogGroups(projects: Project[]) {
  const groups = new Map<string, Project[]>();
  for (const project of projects) {
    const name = project.collection?.trim().toLowerCase();
    const key = name ? `collection:${name}` : `project:${project.id}`;
    const group = groups.get(key);
    if (group) group.push(project);
    else groups.set(key, [project]);
  }
  return groups;
}
