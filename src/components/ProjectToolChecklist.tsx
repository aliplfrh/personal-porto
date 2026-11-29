import { useState } from 'react';
import type { ToolEntry } from '../content/types';
import { ToolIcon } from './TechStack';

interface Props {
  catalog: ToolEntry[];
  selected: string[];
  onChange: (tools: string[]) => void;
}

const toolKey = (name: string) => name.trim().toLowerCase();

export default function ProjectToolChecklist({ catalog, selected, onChange }: Props) {
  // Keep older, unlisted tools available if the editor unchecks one by mistake.
  const [initialSelection] = useState(selected);
  const options = new Map<string, ToolEntry>();
  for (const tool of catalog) {
    if (tool.name.trim()) options.set(toolKey(tool.name), tool);
  }
  for (const name of [...initialSelection, ...selected]) {
    const key = toolKey(name);
    if (key && !options.has(key)) options.set(key, { name, iconUrl: '' });
  }
  const checked = new Set(selected.map(toolKey));

  return (
    <fieldset className="admin-fieldset">
      <legend>Tools / tech stack</legend>
      <div className="admin-tool-options">
        {[...options].map(([key, tool]) => (
          <label key={key} className="admin-checkbox admin-tool-option">
            <input type="checkbox" checked={checked.has(key)} onChange={event =>
              onChange(event.target.checked
                ? [...selected, tool.name.trim()]
                : selected.filter(name => toolKey(name) !== key))
            } />
            <ToolIcon key={tool.iconUrl} tool={tool} />
            <span>{tool.name}</span>
          </label>
        ))}
      </div>
      <small className="admin-tool-hint">Missing an app? Add its name and logo in the Tools tab.</small>
    </fieldset>
  );
}
