# SOURCE Website — New Repository Package

Responsive React + TypeScript + Vite website for SOURCE (Sustainable Outcomes in Research of Civil Engineering), Mymensingh Engineering College.

## Included features
- Responsive homepage and navigation
- About, Research, Core Pillars, Events, Publications, Committee, Gallery, Join Us and Contact sections
- Separate Executive Committee, Faculty Advisors and General Members profiles
- Events filter: Seminar, Workshop and Competition
- Supabase email/password login with Admin approval for new member accounts
- Admin CMS for Home, About, Research, Pillars, Events, Eccentric, Publications, Committee, Gallery, Join Us and footer/contact text
- Admin dashboard for research, pillars, eccentric entries, publications, events, team profiles, gallery and membership requests
- Member self-service profile editing and profile-photo upload to persistent Supabase Storage
- Rendering error boundary and Vercel SPA rewrite

## Important: existing Supabase project
This package is configured to use the existing SOURCE Supabase project. Do **not** create a new Supabase project, run `supabase/schema.sql`, reset the database, or change existing admin accounts as part of deployment. The SQL file is included only as a reference for the expected table structure; it is not a deployment step.

The browser-side Supabase URL and publishable/anon key are public client configuration. Never place a Supabase service-role or secret key in this repository.

## Upload to GitHub (Windows)
1. Extract this ZIP on your computer.
2. Open `https://github.com/mubs266/SOURCE-Website-New`.
3. Click **uploading an existing file**.
4. Open the extracted folder and select all its contents, including `src`, `public`, `supabase`, `package.json`, `index.html`, config files and `.gitignore`.
5. Drag the selected contents into the GitHub upload area. Do not upload the ZIP file itself and do not upload a parent folder containing another nested project folder.
6. Wait for uploads to finish. Commit message: `Initial SOURCE website`. Click **Commit changes**.

## Vercel deployment
1. In Vercel choose **Add New → Project** and import `mubs266/SOURCE-Website-New`.
2. Framework preset: **Vite**. Root Directory: `./`.
3. Build Command: `npm run build`. Output Directory: `dist`. Install Command: `npm install`.
4. Add these Environment Variables for Production, Preview and Development:
   - `VITE_SUPABASE_URL` = `https://bphpdxbpokrazimcmqxd.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = the existing project's publishable/anon browser key.
5. Deploy. If variables are added or changed after deployment, redeploy so Vite includes them in the build.

The source code has a public-client fallback for the existing project, but setting the Vercel variables explicitly is still recommended.

## Local development
Requires Node.js 20+.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

## Before launch
The package must be built and checked in the deployment environment before treating the deployment as production-ready. Confirm that the existing Supabase schema has the tables and Storage bucket expected by the app. Do not run the included SQL against the live database without reviewing it first.


## Latest update: Admin CMS, Member Approval and Persistent Storage

Before deploying, run `supabase/source-admin-cms-approval-migration.sql` ONCE in the existing Supabase project's SQL Editor. It is additive and preserves existing records and Admin roles. Do not run the older `member-features-migration.sql` or rerun `schema.sql` against a populated production database.

For the requested no-email workflow, turn OFF Supabase Authentication > Providers > Email > Confirm email. New signups will then be created without confirmation emails but will remain Pending until an Admin approves them. No approval email is sent in this version.

Admins can edit page headings/intros and About/footer contact details, manage Research/Pillars/Events/Eccentric/Publications/Committee/Gallery entries, and approve/reject member accounts. Join-form membership requests remain a separate queue. Approved members can update their own profile and profile photo. Images are stored in the existing persistent `source-images` Supabase Storage bucket; public read is enabled for published website imagery, while upload permissions are restricted by role and member folder.

Keep the current Vercel environment variables and existing Supabase project. Do not run the original `schema.sql` again and do not create a new Supabase project. A production build must pass in your local environment or Vercel before deployment is considered verified.
