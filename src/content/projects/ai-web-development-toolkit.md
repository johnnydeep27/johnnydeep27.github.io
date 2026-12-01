---
title: AI Web Development Toolkit
summary: AI Web Development Toolkit v1.2.0 pairs an Astro starter with risk-based design, accessible motion and release verification.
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
version: v1.2.0
links:
  - label: View the v1.2.0 release notes
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/releases/tag/v1.2.0
  - label: View the tagged source
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/tree/v1.2.0
  - label: View the passing GitHub Actions run
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/actions/runs/46582974488
    kind: ci
sources:
  - label: templates/astro-starter/
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/tree/v1.2.0/templates/astro-starter
    description: Static site, browser tests and Lighthouse configuration.
  - label: standards/
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/tree/v1.2.0/standards
    description: Design, accessibility, performance, security and search requirements.
  - label: workflows/delivery.md
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/blob/v1.2.0/workflows/delivery.md
    description: The sequence from a verified brief to release and case-study documentation.
  - label: skills-lock.json
    url: https://github.com/johnnydeep27/ai-web-development-toolkit/blob/v1.2.0/skills-lock.json
    description: Upstream skill sources, pinned revisions, paths and digests.
workflowTitle: Delivery workflow
workflow:
  - Verify the brief and choose a risk level
  - Approve a design direction or confirm the handoff
  - Build responsive components and purposeful motion
  - Run risk-based accessibility, security and build checks
  - Release with approval and record the evidence
evidence:
  title: Release verification
  context: Test counts for the v1.2.0 toolkit release.
  items:
    - value: "5"
      label: Toolkit validator unit tests passed
    - value: "65"
      label: Cloudflare validator tests passed on Alpine
    - value: "76"
      label: Astro starter browser tests passed
---

## Problem and scope

Each new site needs a way to check keyboard access, reflow, indexing and performance before release. I built a versioned starting point that puts those checks beside the starter, design standards and delivery instructions.

## My contribution

I organized the repository around a static Astro starter, standards, checklists and GitHub Actions. The five-phase workflow scales verification across three levels, from static sites to CMS integrations and apps that handle sensitive data. One brief, one primary design skill per pass and specialists selected for specific risks keep AI context and token use focused. The workflow records evidence once and scales testing to the project.

## What v1.2.0 adds

- **UI/UX design methodology.** Choose a visual direction based on the audience, brand and primary task. Use focused skills for research, responsive layout or critique when the brief calls for them.
- **Accessible motion engineering.** The new motion skill starts with CSS and native APIs, with guidance on reduced motion, keyboard and touch interaction, and performance. Motion is optional for suitable React interactions and GSAP is optional for complex timelines or scroll-linked effects.
- **Design-to-code handoffs.** The new skill maps approved Figma frames, Photoshop files, PDFs and other visual references to existing design tokens and responsive components. It records missing layouts or interaction states and compares browser screenshots with the source. Figma MCP is an optional connection for authorized design files.
- **Focused security auditing.** The toolkit keeps its lightweight review and adds Cloudflare guidance as an optional specialist reference for defensive source reviews and report validation.

The release pins upstream skill revisions separately from the toolkit-authored skills. Cloudflare guidance, Motion, GSAP and Figma MCP are available for future projects when they fit the scope. The evidence below covers the toolkit release and starter.

## Engineering decisions

- **Static pages and native navigation.** Astro generates HTML for the example site. The starter can test links, landmarks and focus without adding a client-side framework.
- **Explicit release modes.** The sample ships as a fictional concept with visible disclosure and `noindex`. The production build checks for an HTTPS canonical origin, and the sample itself rejects a production build until it has been replaced.
- **Browser tests against the build.** Playwright exercises the output served by Astro preview. Separate axe tests let an accessibility scan run independently of keyboard navigation assertions.

## Verification and limits

Both required GitHub Actions jobs passed for the [verified release commit](https://github.com/johnnydeep27/ai-web-development-toolkit/commit/9590f89ac268127a2fa6a0074370a74904eeab38). The starter’s 76 browser tests covered Chromium, Firefox, desktop WebKit and mobile WebKit emulation, including axe checks. The dependency audit reported zero known vulnerabilities, and the secret scan reported zero findings.

Lighthouse passed the configured checks. Three local lab runs on the fictional starter scored 100 for performance and accessibility and 96 for best practices. The starter uses `noindex` in concept mode, where the SEO threshold is disabled.

## Lesson from browser testing

The Windows keyboard probe caught a difference in default Tab behavior. Removing explicit sequential focus from the sample links caused both WebKit profiles to skip the affected link. Chromium and Firefox preserved the order. That result is recorded in the starter so a future refactor can verify keyboard behavior across engines.

Manual screen-reader, zoom, real-device and deployment checks remain separate in the release checklist.
