import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const admin = readFileSync(new URL('../src/pages/Admin.tsx', import.meta.url), 'utf8');

test('admin uses a dashboard shell and keeps each original editor', () => {
  assert.ok(admin.includes('className="admin-page admin-shell"'));
  assert.ok(admin.includes('className="admin-sidebar"'));
  assert.ok(admin.includes('<main id="main" className="admin-workspace"'));
  for (const tab of ['Dashboard', 'Hero', 'About', 'Experience', 'Tools', 'Projects', 'Resume']) {
    assert.ok(admin.includes(`'${tab}'`), `Missing ${tab}`);
  }
  assert.match(admin, /\/\.netlify\/functions\/content/);
  assert.match(admin, /\/\.netlify\/functions\/upload/);
  assert.match(admin, /\/\.netlify\/functions\/login/);
});

test('overview derives its metrics from editable content, not task/team demo data', () => {
  for (const name of ['projects', 'tools', 'workExperiences', 'studyExperiences']) {
    assert.match(admin, new RegExp(`draft\\.${name}\\.length`));
  }
  assert.doesNotMatch(admin, /app1Projects|app1Activity|app1Chart|Team members|Active tasks|Task throughput/);
});

test('sidebar has mobile toggle and active navigation state', () => {
  assert.match(admin, /aria-expanded=\{navOpen\}/);
  assert.match(admin, /aria-current=\{activeTab === tab \? 'page' : undefined\}/);
  const css = readFileSync(new URL('../src/pages/Admin.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
