# AION — The Future Inverter

**Don't predict the future. Design the futures that survive.**

AION is a browser-based **inverse-design simulator**. Starting with a desired outcome, it exhaustively tests affordable intervention plans across reproducible fictional futures. Its objective is to identify the least-cost tested plan that reaches a user-defined resilience target, or the strongest alternative under the budget.

> Research prototype. The data, costs and model relationships are synthetic; AION does not predict real events or provide professional advice.

## Live demo

- **[Launch AION](https://aion-the-future-inverter.vercel.app)**
- **[Read the online user guide](https://aion-the-future-inverter.vercel.app/guide.html)**

## Use the system

1. Open the simulator and choose a fictional crisis.
2. Set the stress intensity, minimum service level, required successful worlds and intervention budget.
3. Select **Invert the future** to run the search.
4. Compare baseline and selected-plan success rates, trajectories and service-level minima.
5. Toggle interventions to explore counterfactual alternatives; restore the optimum or generate new worlds.

[Full user guide](docs/USER_GUIDE.md) · The public app also has a linked **User guide** page at `/guide.html`.

### Reproducible default example

| Setting | Value |
|---|---|
| Scenario | Compound crisis |
| Seed | 2027 |
| Shock intensity | 120% |
| Minimum service | 48% |
| Target success | 80% |
| Budget | 12 credits |

The default test enumerates 97 affordable combinations across 128 fictional disturbance sequences (12,416 world-plan evaluations). Baseline: 28/128 successful worlds (22% rounded). Selected plan: 112/128 (88% rounded), using islanded microgrids, water reserves and rapid repair teams. Results are strictly model-generated.

## Architecture

- HTML, CSS, and JavaScript ES modules; zero runtime dependencies.
- Six interacting service systems; directed dependency weights, shock sequences and recovery terms.
- Eight binary interventions; up to 256 masks, bounded to 128 worlds and 12 weeks.
- Paired scenario evaluation with deterministic seeded generation.
- Fully client-side optimization. No account, database, server API, telemetry, or external service is needed.
- Public Vercel build exposes only the approved static assets. The optional portable Worker provides read-only routes and HTTP security headers.

## Local development

Prerequisite: Node.js 22+.

```sh
npm test
npm run dev
```

Open `http://127.0.0.1:4173` in a browser. The local dev server uses the hardened Worker handler. To generate the public deployment output:

```sh
npm run build
```

The build places only the simulator, guide, stylesheet, browser modules and error page in `dist/`.

## Deployment

Import this repository into Vercel using the **Other** framework preset (or automatic detection); the checked-in `vercel.json` specifies the build command, output directory, and security response headers. The first production release was deployed directly from the verified source snapshot because Vercel's GitHub integration needs access to this repository. To enable automatic deployments for future `main` pushes, authorize the repository in the Vercel GitHub integration and connect it under Project Settings → Git. The public Vercel deployment is intentionally accessible without sign-in; the separate private ChatGPT Site is not changed.

## Security

See [SECURITY.md](SECURITY.md). The application uses a strict Content Security Policy, Trusted Types in supported browsers, safe DOM construction, input bounds, browser permission restrictions and a dependency-free architecture. Authorized/public users can read and modify their own client-side code; these measures are not an independent penetration test.

## Model limitations

The synthetic scenarios are not calibrated to a real city. Success fractions are outcomes under the specified model, not forecasts or calibrated real-world probabilities. The optimizer finds an optimum only over its predefined intervention space; a real application requires validated causal data, testing, governance, and decision-makers.
