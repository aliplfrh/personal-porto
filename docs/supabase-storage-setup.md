# Admin image uploads: Supabase Storage

The admin panel sends image files to `/.netlify/functions/upload`. That function
checks the existing admin session, validates the file (PNG, JPEG, GIF or WebP;
maximum 5 MB), and uploads it to **Supabase Storage**. Only the resulting public
URL is saved with the rest of the admin content in Netlify Blobs when you click
**Save changes**. Resume PDFs continue to use Netlify Blobs.

## One-time setup

1. Create a Supabase project at https://supabase.com/dashboard.
2. In **Storage**, create a bucket named `portfolio-assets` and set it to
   **Public**. The portfolio must be able to read its images anonymously.
   Do not grant anonymous `INSERT`/`UPDATE`/`DELETE` permissions to the bucket;
   uploads go through the authenticated Netlify Function using a server key.
3. In **Project Settings → API**, copy the project URL and its **service_role**
   key (or legacy service-role-compatible server key). In Netlify **Site
   configuration → Environment variables**, add `SUPABASE_URL` and
   `SUPABASE_SERVICE_ROLE_KEY`. Make them available to Functions; never add
   `VITE_` to either name or put the key in client-side code.
4. Deploy the site. Sign in to `/admin`, upload an image, click **Save changes**,
   then reload the public page to confirm the new image URL works.

The admin authentication variables (`ADMIN_USERNAME`, `ADMIN_PASSWORD`,
`SESSION_SECRET`) and Netlify Blobs must stay configured. For local upload
testing use `netlify dev` with those variables configured; plain `npm run dev`
only runs Vite and does not serve Netlify Functions.

Existing images and resume URLs remain as they are. This change does **not**
copy old files from Imgur/Netlify Blobs to Supabase or delete them. Replace an
image in `/admin` to store a new copy in Supabase. The Statement portrait is
currently a hard-coded Imgur URL and is not editable through `/admin` yet.

New images get unique object names under `portfolio-assets/images/`. Uploads
that are abandoned before **Save changes** and replaced images are not
automatically deleted; clean up unused files in the Supabase dashboard if
needed. If Supabase is not configured or is unavailable, image uploads fail
with an error rather than silently falling back to another storage provider.
