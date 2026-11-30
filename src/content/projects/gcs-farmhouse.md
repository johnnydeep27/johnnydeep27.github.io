---
title: GC’s Farmhouse
summary: An independent hospitality website concept with responsive property pages, a keyboard-accessible photo gallery and a sample inquiry that stays in the browser.
order: 0
featured: true
kind: Independent website concept
context: personal
projectType: static-site
publication: public
detailStatus: case-study
version: v1.0.0
platforms:
  - Astro
  - TypeScript
  - Tailwind CSS
  - Playwright
  - axe
  - Lighthouse
  - GitHub Actions
links:
  - label: Visit the live concept
    url: https://johnnydeep27.github.io/gcs-farmhouse-concept/
    kind: live
  - label: View the GitHub repository
    url: https://github.com/johnnydeep27/gcs-farmhouse-concept
  - label: View the production CI run
    url: https://github.com/johnnydeep27/gcs-farmhouse-concept/actions/runs/46344051115
    kind: ci
screenshotCredit: Property photography is AI-generated and illustrative.
screenshots:
  - path: images/projects/gcs-farmhouse/home-desktop.webp
    alt: Desktop homepage with the headline “A house for getting together” beside a farmhouse illustration.
    caption: Desktop homepage. Property photography is AI-generated and illustrative.
    width: 1280
    height: 800
  - path: images/projects/gcs-farmhouse/gallery-mobile.webp
    alt: Mobile Interiors gallery with a dining room illustration displayed in a single column.
    caption: Mobile gallery. The property imagery is AI-generated and illustrative.
    width: 390
    height: 720
evidence:
  title: Production verification
  context: GitHub Actions checked the exact static files deployed to GitHub Pages.
  items:
    - value: "208"
      label: Passing production CI browser tests
    - value: "10 / 10"
      label: Content routes passed Lighthouse quality gates
    - value: "173"
      label: Static files verified against the release manifest
---

## Project overview

I built GC’s Farmhouse as an independent hospitality website concept. The ten content pages let visitors explore a sample property, plan a stay or celebration and generate a sample inquiry in their browser. The AI-generated photography is illustrative. The live site carries a visible concept disclosure and a `noindex` directive.

## Responsive design and accessibility

Astro delivers static HTML styled with Tailwind CSS. TypeScript adds keyboard and touch controls to the gallery. Opening the lightbox puts focus inside the dialog, and closing it returns focus to the selected photo. Back to Top respects reduced-motion preferences, accommodates compact layouts and returns focus to the top disclosure. Playwright and axe checked browser behavior and accessibility.

## Release verification

The production run passed all 208 Playwright tests. All ten content routes met the Lighthouse quality gates for performance, accessibility and best practices. Desktop browser and physical-device checks on iPhone Safari and Android Chrome passed.

GitHub Actions automated the GitHub Pages deployment. The guarded workflow verified all 173 static files against the SHA-256 manifest before publishing. The [v1.0.0 release](https://github.com/johnnydeep27/gcs-farmhouse-concept/releases/tag/v1.0.0) points to the verified deployed commit.
