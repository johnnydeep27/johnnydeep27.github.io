# Portfolio release runbook

The portfolio uses static Astro output, a typed project collection, shared professional data and native browser interactions. Local release preparation follows the Level 1 workflow in AI Web Development Toolkit v1.2.0 at `9590f89ac268127a2fa6a0074370a74904eeab38`. The palette, type and layouts follow the approved Graphite & Amber editorial design. [Toolkit release](https://github.com/johnnydeep27/ai-web-development-toolkit/releases/tag/v1.2.0)

## Publication states

| State | Source and behavior |
| --- | --- |
| Approved public | Markdown in `src/content/projects/` has `publication: public`. The public project index and detail routes use those entries. Shared professional data in `src/data/` covers approved identity, recruitment links, ordinary employment and capabilities. |
| Pending review | Keep entries in the ignored `.review/private/projects/` directory with `publication: review`. Set `PORTFOLIO_LOCAL_REVIEW=1` to add them to a loopback-only preview under `.review/local-preview-dist/`. Pending numeric evidence can be supplied through `PORTFOLIO_LOCAL_REVIEW_METRICS` as JSON with the keys `pageSpeed`, `lcp` and `accessibility`, each holding a before-and-after pair. Use seconds for LCP. CI and production reject review mode. |
| Confidential | Keep original personal documents, private source, credentials and confidential assets outside the checkout, including the review directory. |

The project collection validates the publication state against the file location and prohibits public links to review-only entries. Confirm approval before moving approved copy into the public collection. Update the approved route inventory in `scripts/check_publication.py` and its tests when adding a public route. Keep review reports, screenshots, private outputs and historical planning material off the Git index. Review retained tracker references and any previously committed material separately. The build guard checks the public artifact’s route list, internal links, sitemap, script types, allowed asset formats and résumé.

The approved recruitment email appears in HTML and the résumé PDF. Both surfaces make it available to visitors and automated collectors. LinkedIn and GitHub identify the portfolio owner. The site uses static links and keeps recruitment handling in the owner’s chosen email client.

## Analytics and consent

Production HTML loads a first-party consent script. The initial card offers equal opt-in and decline controls. The footer links to the privacy policy and a preferences dialog where visitors can withdraw at any time. The Google tag loads after opt-in. The default noindex build has no active analytics script. In the local production candidate, intercept Google requests during browser tests to keep test traffic out of the real property.

The site emits `resume_download` on download link activation, `project_click` on case study and project resource links, `github_click` and `linkedin_click` on profile links, `contact_click` on Contact navigation, and `email_click` on email links. Email delivery is outside the site, so there is no `contact_form_submit` event. Link-specific event data consists of the event name and, for project links, the public project slug. The site sends an explicit page view and adds the same page context to each event. Page URLs exclude query strings and fragments. Referrers are reduced to their origins.

The project inquiry emits `project_inquiry_start` on the first answer and `project_inquiry_submit_success` after API confirmation. The same opt-in governs both events and their only contextual parameters are the existing page location and referrer. The form works with analytics declined.

For stream `G-P1312E2Z3W`, turn off Enhanced Measurement in GA4 and turn off Allow user-provided data capabilities in the Google tag settings. These settings keep automatic link collection and user-provided data detection outside the portfolio’s measurement scope. Confirm the property’s retention and sharing settings. After an authorized deployment, use Tag Assistant or DebugView to check consent and receipt in the real property. [Enhanced Measurement documentation](https://support.google.com/analytics/answer/9216061) · [Google tag settings](https://support.google.com/analytics/answer/12131703) · [Consent mode verification](https://developers.google.com/tag-platform/security/guides/consent-debugging)

## Build and verify locally

Use Node 22.23.4 and the existing lockfile. Run the [local setup](../README.md#run-locally). The default build writes the noindex portfolio and inquiry preview to `dist/`. Set `RELEASE_MODE=production`, `PORTFOLIO_TARGET=pages` and `SITE_URL=https://johnnydeep27.github.io` for the local Pages candidate at `.review/production-dist/`. Serve either on loopback. The Pages candidate exercises the root host, sitemap, canonical URLs, social metadata and identity graph. Generated asset and report folders are ignored.

```powershell
npm.cmd ci
npx.cmd --no-install playwright install chromium firefox webkit
npm.cmd run check
npm.cmd run build
python -B scripts/check_publication.py --output dist
python -B scripts/check_secrets.py
npm.cmd run test:preview
npm.cmd run audit:deps
git diff --check

$env:RELEASE_MODE = 'production'
$env:PORTFOLIO_TARGET = 'pages'
$env:SITE_URL = 'https://johnnydeep27.github.io'
try {
  npm.cmd run build
  python -B scripts/check_publication.py --output .review/production-dist --target pages --indexing true
  npm.cmd run test:preview
  npm.cmd run audit:lh
} finally {
  Remove-Item Env:RELEASE_MODE,Env:PORTFOLIO_TARGET,Env:SITE_URL
}
```

Run the separate preview commands in order and stop any manually started preview first. Lighthouse can use an installed Chromium executable through `CHROME_PATH`. The release workflow treats applicable scores below 95 as failures. Browser and Lighthouse results are local, and the lab timings are separate from field performance.

On a Windows QA machine where Internet Download Manager intercepts Firefox’s PDF request, use `PORTFOLIO_ISOLATE_PDF_DOWNLOAD=1` for Playwright. This opt-in feeds Firefox the exact bytes and headers fetched from the local preview so the test can exercise the click and complete the download. CI uses the normal network path.

## Generate the résumé

Build the default public preview, then run `node scripts/render-resume.mjs` with the installed Playwright Chromium. It renders `/resume/` in print mode and writes the tagged A4 PDF to `public/john-curbi-resume.pdf`. The US Letter proof goes to the ignored review folder. Rebuild after regeneration so the PDF is present at the download URL. Verify text extraction, document language and title, selection, links, tags and page breaks for each regeneration. Keep the generated copy and shared HTML in sync.

## Staging and deployment

The workflow is manual and limited to `main`. The build job has read-only contents permissions. The deployment job receives Pages and OIDC write permissions. The `github-pages` environment is the approval boundary. The release input is separate from the indexing input. The default indexing input is false. The artifact consists of the verified `dist/` build at the root Pages base. [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [GitHub Actions security guidance](https://docs.github.com/en/actions/reference/security/secure-use)

Before a future release, review the staged source and confirm the Pages source is GitHub Actions and the deployment environment has the intended approval rules. Verify the target is `https://johnnydeep27.github.io/`. A Pages static artifact cannot configure arbitrary HTTP response headers. Host-provided headers and HTTPS must be checked after an authorized deployment. Any required custom response-header policy needs a hosting layer that supports it. [GitHub Pages hosting model](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Pages response-header discussion](https://github.com/orgs/community/discussions/54257)

The indexing input controls HTML directives and the sitemap. Excluding the standalone résumé PDF from search requires a host-level `X-Robots-Tag: noindex` header. Resolve that hosting requirement before dispatch if the first deployment must exclude the PDF from search. [Google Search indexing rules](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

Proposed commands for a later authorized release

```sh
python -B scripts/check_publication.py
git add --dry-run -- .github .gitignore .node-version AGENTS.md README.md astro.config.mjs deploy docs lighthouserc.cjs netlify.toml package-lock.json package.json playwright.config.ts public release.config.mjs scripts src tests tsconfig.json
git diff --cached --name-only
```

After approval to stage and commit the named public files, push only the reviewed `main` branch. Keep local application checkpoint refs private and exclude them from any push. Dispatch the workflow on the reviewed `main` revision only after explicit deployment authorization. Set `enable_indexing=true` only with separate indexing approval.

```sh
gh workflow run pages-release.yml --ref main -f authorize_release=true -f enable_indexing=false
```

Record the released revision, indexing setting and successful deployment run. If a release needs rollback, restore the last approved revision on `main` through a reviewed revert, rerun the workflow with the prior authorized indexing setting, and verify the live result.

For the initial v1.0.0 release, the rollback is to unpublish the current deployment. With admin or maintainer access, open Settings → Pages and choose **Unpublish site** from the menu beside the live site URL. Check the production URL to confirm the deployment is unavailable. To restore service, dispatch the workflow from a reviewed revision with the approved indexing setting. Unpublishing leaves repository contents and configuration in place. [GitHub Pages unpublishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)

## GitHub Pages and Netlify inquiry releases

GitHub Pages serves the existing professional portfolio. Its release build excludes the inquiry route, bundle and sitemap entry. Contact shows the secondary CTA once the approved Netlify hostname is configured. Netlify serves the frozen inquiry form, privacy policy and shared assets. The Netlify root redirects to the inquiry. The portfolio navigation returns to GitHub Pages, and the inquiry’s privacy and cookie controls stay on Netlify. Both sites use the same consent script and remember choices separately by origin. The Netlify inquiry and privacy pages use noindex.

### Netlify project settings

After release authorization, check the connected Netlify Free project against these settings. Importing a repository as a new project can trigger a deployment, so defer the final import action until approval if a project is still needed. [Netlify import documentation](https://docs.netlify.com/deploy/create-deploys/)

| Setting | Value |
| --- | --- |
| Git provider and repository | GitHub, `johnnydeep27/johnnydeep27.github.io` |
| Production branch | `main` |
| Base and package directories | Repository root. Leave the UI fields blank. |
| Build command | `npm run build` |
| Publish directory | `.review/netlify-dist` |
| Build environment | `NODE_VERSION=22.23.4`, `RELEASE_MODE=production`, `PORTFOLIO_TARGET=netlify`, all in `netlify.toml` |
| Branch deploys and Deploy Previews | Disable both for this project. |

The configuration requires no dashboard environment variables or adapter. Keep `SITE_URL` unset on Netlify. The existing Web3Forms public access key and consent-gated GA4 configuration stay in the shared source. Web3Forms remains the form processor.

The `ignore = "true"` setting stops Git-triggered builds. For an explicitly authorized update, create a build hook for `main` in the project’s Continuous deployment settings. Trigger it once on the approved revision and keep its URL private. Netlify build hooks bypass the ignore command. Leave builds stopped while awaiting approval if the connected project is already configured. [Netlify ignore-build behavior](https://docs.netlify.com/build/configure-builds/ignore-builds/) · [Stop or activate builds](https://docs.netlify.com/build/configure-builds/stop-or-activate-builds/)

After the approved Netlify deployment is verified, set the GitHub repository Actions variable `PORTFOLIO_INQUIRY_ORIGIN` to the confirmed `https://<site>.netlify.app` origin, without a path or trailing slash. The existing manual Pages workflow reads that value. An unset variable leaves the CTA hidden. A published Pages rollback can clear the variable and rebuild, or restore the previous approved artifact through the existing workflow.

### Local verification

Use Node 22.23.4 and the existing lockfile. In separate PowerShell sessions, run the following equivalents of each build. The Pages candidate is indexable for metadata checking and stays inside the ignored review directory.

```powershell
$env:RELEASE_MODE = 'production'
$env:PORTFOLIO_TARGET = 'netlify'
npm.cmd run build
python -B scripts/check_publication.py --output .review/netlify-dist --target netlify
npm.cmd run test:preview -- tests/project-inquiry.spec.ts
```

```powershell
$env:RELEASE_MODE = 'production'
$env:PORTFOLIO_TARGET = 'pages'
$env:SITE_URL = 'https://johnnydeep27.github.io'
npm.cmd run build
python -B scripts/check_publication.py --output .review/production-dist --target pages --indexing true
npm.cmd run test:preview -- tests/home.spec.ts --grep 'Pages contact|robots and sitemap'
```

The Netlify browser tests apply the configured CSP to local documents and mock Web3Forms, hCaptcha and GA4. Before turning on the Pages CTA, check the real Netlify hostname, HTTPS response headers, root redirect, CAPTCHA loading and independent consent. Web3Forms may apply separate restrictions to free hostnames. Authorize any further real submission separately. [Netlify headers](https://docs.netlify.com/manage/routing/headers/) · [Web3Forms troubleshooting](https://docs.web3forms.com/getting-started/troubleshooting)

### Inquiry records and processor settings

- The project inquiry UI is approved and frozen for v1.0. The owner verified localhost email delivery, readable answers, correct Reply-To and passing SPF, DKIM and DMARC. Keep submission emails, submitted personal information and exports outside the repository. Record only the verification outcome. Any further real submission requires separate owner authorization. Automated tests intercept the API and CAPTCHA.
- The owner confirmed hCaptcha is enabled and saved on Web3Forms Free, Advanced Spam Filter is enabled, and the protection level is Basic. Web3Forms retains submissions for three months. The owner manually deletes unsuccessful inquiries from Gmail after six months and keeps accepted client records as needed. The privacy policy discloses these periods and IP address processing. [Web3Forms hCaptcha setup](https://docs.web3forms.com/getting-started/customizations/spam-protection/hcaptcha)
- Before release, verify the real CAPTCHA with keyboard, assistive technology and a physical mobile device. Check host response headers and any CSP against hCaptcha, Web3Forms and the existing consent-gated Google tag. If rollback is necessary, restore the previous verified portfolio artifact to remove the form and its contact link.

## Manual checks

For NVDA on Windows, open the loopback candidate in Firefox or Chrome. Press Tab from the page start, activate Skip to content, then check reverse focus and the header and footer links. Press D and H in browse mode to check landmarks and heading order. Use Insert+F7 to inspect link names. On Contact, check the email and PDF names. On the toolkit case study, activate an On this page link and confirm the destination is identifiable. Open the résumé PDF in a tagged-PDF reader and check page and heading order, link announcements and text selection. Record the browser, NVDA version, route, expected and observed behavior and any failed or untested step.

## Responsible AI-assisted development

AI assisted planning, implementation and QA. Release decisions rely on explicit owner approvals, versioned source evidence and recorded tests. Review-only evidence stays local, and public claims are checked against supplied or public sources.

## Phase 4C release review

29 November 2026

| Surface | Release status |
| --- | --- |
| Homepage, Projects, toolkit case study, Experience, Contact, and HTML résumé | Six approved public content routes, with a custom noindex 404. |
| Recruitment | Contact uses the approved mailto address and approved LinkedIn and GitHub targets. The homepage prioritizes full-time inquiries. The résumé is available in HTML and as an A4 PDF. |
| Public project evidence | The tagged toolkit and public CI checks support the displayed case study. |
| Employer and agency descriptions and numerical evidence | Pending publication clearance. The public review compiled without those routes, summaries, diagrams, links, scope counts or comparisons. |
| Résumé content | Shared employment history and verified professional highlights. Education remains omitted pending confirmed details. |
| Deployment and indexing | The Pages workflow is prepared. GitHub settings, deployment and public indexing await separate authorization. |

### Public route inventory

| Route | Purpose |
| --- | --- |
| `/` | Recruitment CTA, professional summary and selected public evidence |
| `/projects/` | Public project index |
| `/projects/ai-web-development-toolkit/` | Tagged toolkit case study and cited evidence |
| `/experience/` | Employment and technical capabilities |
| `/contact/` | Email, HTML résumé, A4 PDF download and professional profiles |
| `/resume/` | Printable HTML résumé |
| `/404.html` | Custom error page for missing routes |

`/john-curbi-resume.pdf` is the static A4 download. The six content routes use trailing-slash canonicals and account for all sitemap entries in the indexable candidate. The custom 404 is noindex and excluded from the sitemap. The homepage contains the Person and WebSite graph with the approved LinkedIn and GitHub profiles in `sameAs`. The candidate passed title, description, favicon, social metadata, canonical, robots, sitemap and approved-link checks. The noindex preview withholds production canonicals and the public schema.

### Print and recruiting review

The A4 download and US Letter proof both render on two tagged pages. Chromium generated each from the shared HTML at 11 pt, with 15 mm vertical and 16 mm horizontal print margins. Text extraction recovered 398 words in each, in the expected section order. The document title is Résumé | John Curbi and the document language is English. The four embedded destinations match the approved contact and profile URLs. PDF metadata and extracted text showed no local filesystem references. The rendered proofs kept visible ink within the page margins and showed no clipping or overlap.

The separate visual critique reviewed desktop and mobile captures of all seven pages. One source-backed project gives the public index a clear first action. The home evidence inset and toolkit verification band distinguish public test results from ordinary career copy. Contact begins with the email action and its copyable address. The résumé prioritizes recent work and keeps the print output single-column. The approved visual system carries through the public and review builds.

### Browser and accessibility results

The noindex preview and the local indexable candidate each passed 156 Playwright checks across Chromium, Firefox, desktop WebKit and iPhone 13 WebKit emulation. Each run included 28 route and profile combinations scanned with axe for WCAG A and AA rules through 2.2. Those scans found zero violations.

The suite verified the actual 404 status, route metadata, internal and recruitment navigation, anchor targets, link names, the tagged PDF and completed downloads, and case-study navigation with JavaScript disabled. All public pages loaded without runtime JavaScript or external resource requests. Keyboard checks covered both focus directions, an unobscured skip link, visible focus, and contact and download controls. The suite also checked reduced motion, 200% text enlargement and prescribed text spacing at 320 CSS pixels. The separate Chromium review confirmed no horizontal overflow for seven pages at five viewport widths and at native 400% zoom. Local Firefox used the Windows download-manager isolation described above.

### Mobile Lighthouse results

Three local runs per route against the indexable candidate followed the final browser suites. All 18 runs met the 95-point target in each category. Preloading the existing self-hosted fonts resolved the intermittent lab shifts observed on Contact and the HTML résumé in the first pass.

| Route | Performance | Accessibility | Best practices | SEO | LCP (s) | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 | 100 | 100 | 100 | 0.76 | 0.000 |
| `/projects/` | 100 | 100 | 100 | 100 | 0.76 | 0.000 |
| `/projects/ai-web-development-toolkit/` | 100 | 100 | 100 | 100 | 0.76 | 0.000 |
| `/experience/` | 100 | 100 | 100 | 100 | 0.76 | 0.000 |
| `/contact/` | 100 | 100 | 100 | 100 | 0.75 to 0.76 | 0.000 |
| `/resume/` | 100 | 100 | 100 | 100 | 0.76 | 0.000 |

These are simulated mobile laboratory results for this candidate. Historical toolkit results belong to the toolkit case study, and earlier portfolio prototype results remain in the local review archive. Field Core Web Vitals remain unmeasured.

### Source and privacy review

The local main and origin-tracking history contains the initial README revision. Older planning and review material was moved to ignored local storage. The staging dry-run used a scratch index and proposed 64 public files. The actual index remained unchanged. Local application checkpoint refs preserve workspace history and stay outside the proposed branch push.

The publication check verified the default and candidate assets. A comparison across 67 Git-visible source, build and résumé proof files found no review-only slugs or standalone project titles. The public skills copy retains ordinary tool names. The secret scan found zero findings in 93 source and output text files. The npm audit found zero vulnerabilities, and the lockfile matches the tagged starter. The dependency inventory had license metadata for every locked package. It includes a development-only Sentry package under FSL-1.1-Apache-2.0 and an axe development dependency under MPL-2.0. The public artifact contains no dependency JavaScript. The two font files retain their SIL Open Font License notices. The social PNG is original typographic artwork and carried no extra metadata. Git diff validation passed, including a whitespace check of untracked source files.

The opt-in local review built nine pages. Synthetic metrics appeared in the two intended local evidence tables and were absent from both public builds. The saved local review was rebuilt with the synthetic input removed.

### Remaining approvals

1. Sign off on the current public content and PDF for publication. Separately authorize Git staging, commit and the branch push.
2. Clear employer and agency project descriptions, summaries and diagrams, any operational scope figures, and historical performance figures before adding them. For numerical claims, confirm the source reports, tested scope and measurement conditions.
3. Authorize any GitHub Pages settings change and deployment. Confirm the rollback plan for a first release.
4. Authorize public indexing separately. Confirm education details if they should appear in the résumé.

### Remaining manual verification

NVDA was unavailable. Use the manual checks above for desktop screen-reader behavior and tagged-PDF reading order. Physical mobile browser behavior, an ATS import, and the live host’s HTTPS and response headers were outside local verification. The emulated browser and automated accessibility results cover the pre-release candidate.

### Readiness verdict

The public-safe candidate is ready for final approval. Release requires the authorizations above. Git staging, commits, pushes, Pages settings, deployment and public indexing were left untouched.

### Files created and changed

- Added `src/pages/contact.astro`, `public/john-curbi-resume.pdf`, `scripts/render-resume.mjs`, `scripts/check_publication.py`, `.github/workflows/pages-release.yml` and this runbook.
- Updated the profile, career and skills data, project collection and validation, page shell, homepage, Projects, Experience, résumé, robots and sitemap files, and shared and print styles. The Contact route replaces the optional route template.
- Updated Astro release configuration, the standard CI workflow, Lighthouse and Playwright configuration, browser tests, README and AGENTS. Preserved local review files in ignored storage.

Toolkit skills applied were `content-writing`, `portfolio-case-study`, `responsive-design`, `wcag-22-aa`, `technical-seo`, `aeo-geo`, `astro-release`, `github-workflow`, `browser-qa`, `web-performance`, `security-audit`, `code-review` and the separate `anti-ai-slop` critique. The Sites skill guided local preview and visual verification.
