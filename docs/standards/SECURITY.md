# Security and privacy

No secrets in client bundles. Validate server-side when a backend exists; escape output, restrict dependencies, review lockfile and licenses, use HTTPS and deployment-appropriate headers. Minimize collected data and disclose processing. Do not pretend a static form sends data.

Reference: https://cheatsheetseries.owasp.org/

Check locked advisories with npm audit and review package licenses and transitive dependency changes. Record severity, runtime exposure and proposed mitigation. Review changes before applying updates that may break the build. Scan source and built assets for leaked credentials, review third-party resource origins and verify permissions, licenses and provenance for agent skills. Inspect code, scripts, network activity and binary verification before activating an external skill.

Verify live HTTPS and deployment-specific headers, including CSP, content-type sniffing protection and referrer policy. Consider frame restrictions, Permissions-Policy and HSTS where appropriate. Test CSP against actual content and browser behavior. Document host limitations and data retention. If the release adds forms, authentication or a backend, document trust boundaries, validation, access control, session handling, abuse controls, data flows and mitigation evidence.
