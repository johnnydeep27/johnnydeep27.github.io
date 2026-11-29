# pre-launch

- [ ] Build and typecheck
- [ ] Browser and axe tests
- [ ] Manual accessibility checks
- [ ] Lighthouse report
- [ ] Metadata and indexing mode
- [ ] Privacy and security review
- [ ] Deployment authorization

## Manual verification record

Record commit, date, OS, browser, assistive technology, viewport, release mode and route. For every result capture expected behavior, observed behavior, evidence and pass/fail/untested status.

- [ ] Review content, imagery rights, disclosure and nav at 320, 390, 768, 1280 and 1440 CSS px.
- [ ] Use Tab, Shift+Tab, Enter and the keys needed by any custom control. Verify focus order, visibility, bypass, restoration and lack of traps.
- [ ] Use NVDA with Firefox or Chrome, or VoiceOver with Safari. Navigate landmarks and headings, inspect links and controls, and verify dynamic state or error announcements where applicable.
- [ ] Check 200% text resize, 320 CSS px reflow or 400% browser zoom, text spacing, contrast, reduced motion and applicable target-size exceptions.
- [ ] Verify live HTTPS, CSP and headers, crawl directives, canonical, sitemap and base-path assets after authorized deployment.
- [ ] Record dependency advisories, licenses, secret scan scope, residual risks and rollback instructions.
