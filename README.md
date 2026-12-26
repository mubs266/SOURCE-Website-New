# SOURCE Website — New Repository Package

Responsive React + TypeScript + Vite website for SOURCE (Sustainable Outcomes in Research of Civil Engineering), Mymensingh Engineering College.

## Included features
- Responsive homepage and navigation
- About, Research, Core Pillars, Events, Publications, Committee, Gallery, Join Us and Contact sections
- Separate Executive Committee, Faculty Advisors and General Members profiles
- Events filter: Seminar, Workshop and Competition
- Supabase email/password admin login (public sign-up is disabled)
- Admin dashboard for research, publications, events, team profiles, gallery and membership applications
- Supabase Storage image upload support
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


## Latest update: Member Portal and Event Tools

Before deploying this update, run `supabase/member-features-migration.sql` once in the existing Supabase project's SQL Editor. This migration is additive and preserves existing data and admin roles. It changes the default role for future public signups to `member`; never skip this step before enabling public signup.

Members can sign up, sign in, update their name, batch, season, email, phone, Facebook and LinkedIn details, and upload a profile picture. Admins can export member records to `.xlsx`. Events support registration, online meeting and event website links, plus multiple associated photos.

Keep the current Vercel environment variables and existing Supabase project. Do not run the original `schema.sql` again and do not create a new Supabase project.
