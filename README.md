# John Curbi portfolio

Portfolio for John Curbi, Senior WordPress & Web Developer. Astro builds static HTML from typed content and shared professional data. Tailwind CSS and custom design tokens provide the editorial styling. Playwright, axe and Lighthouse verify the built pages. Release preparation follows [AI Web Development Toolkit v1.2.0](https://github.com/johnnydeep27/ai-web-development-toolkit/releases/tag/v1.2.0), commit `9590f89ac268127a2fa6a0074370a74904eeab38`. See the [release runbook and QA record](docs/release.md).

## Run locally

Select Node.js **22.23.4** with your Node version manager. Verify `node --version` matches `.node-version`. On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm`.

```sh
node --version
npm ci
npm run dev -- --host 127.0.0.1
```

For the built-site preview, stop the development server and run:

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

Read the URL printed by Astro. The default build is preview mode. Every preview HTML route emits `noindex, follow`. Keep private material and the original résumé outside the project and any served output.

| Route | Content |
| --- | --- |
| `/` | Professional identity, availability, featured work, capabilities and the full-time recruitment action |
| `/projects/` | Approved project index |
| `/projects/ai-web-development-toolkit/` | Toolkit case study with versioned source and CI evidence |
| `/projects/gcs-farmhouse/` | Independent hospitality website concept, screenshots and production verification |
| `/experience/` | Employment history and technical skills |
| `/contact/` | Approved email, profiles and résumé access |
| `/resume/` | Printable résumé and A4 PDF download |
| `/404.html` | Static error page |
| `/robots.txt` | Crawl directives and a sitemap reference in production-candidate mode |
| `/sitemap.xml` | Eligible canonical routes in the local production candidate |

Approved recruitment destinations live in `src/data/profile.ts`. See the [publication-state instructions](docs/release.md#publication-states) for the optional isolated review.

### Verify production metadata locally

Build the public-safe release candidate with the approved canonical origin. It writes to the Git-ignored `.review/production-dist/` directory. Run the preview and QA commands separately so each can manage its own server.

```powershell
$env:RELEASE_MODE = 'production'
$env:SITE_URL = 'https://johnnydeep27.github.io'
npm.cmd run build
npm.cmd run test:preview
npm.cmd run audit:lh
Remove-Item Env:RELEASE_MODE,Env:SITE_URL
```

## Verify the build

```sh
npx --no-install playwright install chromium firefox webkit
npm run check
npm run build
npm run test:preview
npm run audit:lh
python -B scripts/check_secrets.py
python -B scripts/check_publication.py --output dist
npm run audit:deps
git diff --check
```

Run the preview test and Lighthouse commands separately. Playwright starts its own preview on port 4321 and Lighthouse uses port 4322. Set `CHROME_PATH` if Lighthouse needs the path to a local Chromium browser. CI runs the quality commands and retains reports as GitHub Actions artifacts.

## Typography

Manrope and Inter are self-hosted Latin variable WOFF2 files from Google Fonts, from the CDN paths marked v23 and v20 respectively. The included SIL Open Font License texts retain author attribution. [Manrope source](https://github.com/google/fonts/tree/main/ofl/manrope) · [Manrope license](public/fonts/manrope-OFL.txt) · [Inter source](https://github.com/google/fonts/tree/main/ofl/inter) · [Inter license](public/fonts/inter-OFL.txt)
