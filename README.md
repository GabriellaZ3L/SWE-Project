# SWE-Project

TimeQuest is a React and Supabase study-progress application for Introduction to Software Engineering.

## Website
https://aloiyz.github.io/SWE-Project/ 

## Development

```bash
npm install
npm run dev
```

Configure the Supabase URL and anonymous key in `.env.local`.

## Scripts

- `npm run dev` - start the development server
- `npm run build` - create a production build
- `npm run lint` - run ESLint

## GitHub Pages deployment

The workflow in `.github/workflows/deploy-pages.yml` builds and deploys the site when changes are pushed or merged into `main`. The planned public URL is [https://gabriellaz3l.github.io/SWE-Project/](https://gabriellaz3l.github.io/SWE-Project/); it becomes available after the first successful deployment.

Before deploying, a repository administrator must:

1. Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
2. Add the Actions repository variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Add the deployed URL to the Supabase Auth site's URL and redirect URL configuration.

The workflow intentionally fails if either Supabase variable is missing. Never use a Supabase service-role/secret key in the frontend or workflow build variables.
