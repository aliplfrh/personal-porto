# Admin dashboard adaptation

`/admin` now uses the reference's sidebar, sticky workspace header, summary
cards, and split content panels. The summary is computed from the editable
portfolio data (projects, tools, experiences, bio paragraphs); there are no
sample tasks, team members, notifications, or fabricated chart series.

The existing Hero, About, Experience, Tools, Projects and Resume editors, admin
login, Save changes action, Supabase image upload, and Netlify Blobs content/PDF
storage remain in place. On mobile the sidebar opens as a dismissible drawer
with Escape and keyboard focus containment. The public site is unchanged.

This project is already TypeScript/React/Vite. It uses plain CSS tokens in
`src/index.css`, and page-specific styles now live in `src/pages/Admin.css`;
components are stored under `src/components/` (with `src/components/ui/` for
reusable UI adaptations). There is no Tailwind or shadcn configuration. The
reference also imports `app-1-utils` files that were not supplied. Installing
the full shadcn/Recharts/Radix stack just for a visual redesign would add
unused dependencies and fake dashboard features, so the layout was adapted to
the existing CSS system and existing `lucide-react` dependency instead.

If the site later adopts shadcn, run `npx shadcn@latest init` after configuring
Tailwind for Vite (`npm install -D tailwindcss @tailwindcss/vite` and register
`@tailwindcss/vite` in `vite.config.ts`; add `@import "tailwindcss";` to the
main stylesheet and configure the `@/` alias in Vite and `tsconfig`). Point
the CLI's component alias at
`src/components/ui`; that folder keeps shared primitives separate from page
components and makes registry imports resolve consistently. This migration is
optional and is **not** required for the current admin dashboard.
