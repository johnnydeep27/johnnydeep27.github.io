---
title: AI Web Development Toolkit
summary: A versioned Astro starter and delivery workflow that make accessibility, performance and release checks repeatable.
order: 1
featured: true
kind: Personal project
context: personal
projectType: toolkit
publication: public
platforms:
  - Astro
  - Playwright
  - GitHub Actions
detailStatus: case-study
version: v1.1.0
links:
  - label: View the tagged source
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/tree/v1.1.0
  - label: View the passing GitHub Actions run
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/actions/runs/46350448484
    kind: ci
sources:
  - label: templates/astro-starter/
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/tree/v1.1.0/templates/astro-starter
    description: Static site, browser tests and Lighthouse configuration.
  - label: standards/
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/tree/v1.1.0/standards
    description: Design, accessibility, performance, security and search requirements.
  - label: workflows/delivery.md
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/blob/v1.1.0/workflows/delivery.md
    description: The sequence from a verified brief to release and case-study documentation.
workflowTitle: Delivery workflow
workflow:
  - Verify the brief and choose a project level
  - Approve a responsive design
  - Build with the pinned Astro starter
  - Verify with Playwright, axe and Lighthouse
  - Release with approval and document the work
evidence:
  title: Release verification
  context: The v1.1.0 starter was checked on Windows with Node 22.23.4.
  items:
    - value: "76"
      label: Passed browser tests
    - value: "4"
      label: Browser profiles
    - value: "0"
      label: Automated axe violations
---

## Problem and scope

Each new site needs a way to check keyboard access, reflow, indexing and performance before release. I built a versioned starting point that puts those checks beside the starter, design standards and delivery instructions.

## My contribution

I organized the repository around a static Astro starter, standards and checklists, test scripts and GitHub Actions. I documented how to select a skill for a specific task and record what a check actually covered. AI-assisted workflows are one part of the toolkit. The same review and test requirements apply to their output.

Version 1.1.0 scales verification across three levels, from static portfolios to CMS integrations and apps that handle sensitive data. It moves Linux browser checks earlier and retains CI diagnostics when a check fails.

## Engineering decisions

- **Static pages and native navigation.** Astro generates HTML for the example site. The starter can test links, landmarks and focus without adding a client-side framework.
- **Explicit release modes.** The sample ships as a fictional concept with visible disclosure and `noindex`. The production build checks for an HTTPS canonical origin, and the sample itself rejects a production build until it has been replaced.
- **Browser tests against the build.** Playwright exercises the output served by Astro preview. Separate axe tests let an accessibility scan run independently of keyboard navigation assertions.

## Verification and limits

The tagged README records successful inventory validation, five unit tests, a type check and a build. The browser suite ran in Chromium, Firefox, desktop WebKit and mobile WebKit emulation. The tagged commit also passed the public GitHub Actions workflow.

Three Lighthouse lab runs on the fictional starter recorded 100 for performance and accessibility, 96 for best practices and 63 for SEO. Those scores describe the sample under verification conditions. It deliberately emits `noindex`, so the SEO gate applies only to production mode.

## Lesson from browser testing

The Windows keyboard probe caught a difference in default Tab behavior. Removing explicit sequential focus from the sample links caused both WebKit profiles to skip the affected link. Chromium and Firefox preserved the order. That result is recorded in the starter so a future refactor can verify keyboard behavior across engines.

Manual screen-reader, zoom, real-device and deployment checks remain separate in the release checklist.
