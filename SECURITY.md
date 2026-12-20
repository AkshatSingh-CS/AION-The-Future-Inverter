# Security policy and threat model

AION is a public, read-only educational simulation. The Vercel deployment is intentionally accessible without sign-in; the original private ChatGPT Site maintains its separate platform authentication. The public repository contains no hosting credentials, tokens, environment files, internal Site ID or personal data.

## Implemented controls

- Strict CSP: only same-origin external scripts and styles; no inline scripts, network APIs, frames, objects, embedded workers or forms, and Trusted Types enforcement in supported browsers.
- Clickjacking protection, HSTS, nosniff MIME types, no-referrer policy, same-origin resource restrictions and permissions denial for unneeded browser capabilities.
- Explicit build allowlist; only static files are deployed on Vercel. The optional Worker exposes allowlisted read-only GET/HEAD routes.
- No application backend, authentication secrets, database, analytics, tracking code, CDNs or third-party runtime dependencies.
- Safe DOM node construction and bounded scenario, budget, threshold, seeds, action masks, world count and time-horizon validation.
- Deterministic local tests covering hostile inputs, routes, headers and expected simulation results.

## Boundaries

The project does not guarantee protection from all attacks. Vercel handles hosting, TLS termination and HTTP method/routing behavior for the public version; platform behavior may differ from the optional Worker. Browser extensions and authorized users can inspect or modify client code. AION does not provide validated real-world risk assessments.

Please report suspected vulnerabilities privately to the repository owner rather than publishing exploit details in a public issue. No bug bounty is implied.

## Verification

Run `npm test`. It builds and checks the static output and optional Worker, rejects malformed and oversized inputs, and verifies the default reproducible experiment.
