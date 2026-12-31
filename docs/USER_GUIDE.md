# AION User Guide

## 1. Objective

AION reverses the usual direction of a scenario question: rather than asking what a particular decision might lead to, define a target outcome and find the cheapest intervention combination that meets it in a synthetic model.

## 2. Start a simulation

1. Open AION in your browser.
2. Choose **Compound crisis**, **Extreme heat**, or **Network outage**.
3. Adjust the parameters below.
4. Click **Invert the future**.
5. Review the selected plan, then toggle switches to explore alternative actions.

| Control | What it changes |
|---|---|
| Shock intensity (60–150%) | Scales the fictional damage to services |
| Minimum service level (25–75%) | Required floor each service must maintain during every modeled week |
| Required successful worlds (50–95%) | Fraction of 128 scenarios which must meet the floor |
| Intervention budget (0–28 credits) | Maximum combined fictional cost |
| Generate a new set of worlds | Changes the seed and creates different test scenarios |
| Restore optimum | Reverts manual intervention choices to the optimizer's selected plan |

The system is deterministic for a given seed and parameters. Credits and service scores are unitless model quantities, not measured economic values.

## 3. Interpret the outputs

- **Without intervention:** the fraction of worlds where the baseline keeps every service at or above the floor.
- **Selected intervention:** the fraction of the same worlds meeting the floor with the chosen intervention set.
- **Worlds rescued:** net percentage-point improvement in successful worlds, not literal lives saved.
- **Timeline:** median weekly minimum-service score and the 10th–90th percentile envelope across worlds. The dashed line marks the service floor.
- **Cascade analysis:** per-service mean of the lowest score each world reaches. It can identify which modeled dependencies are limiting a plan.
- **Smallest viable plan:** the least-cost tested set of actions satisfying the success target; if none exists within the budget, the best attainable alternative is shown explicitly.
- **Search statistics:** affordable combinations include every plan within the budget, including the no-intervention plan. Qualifying plans are the affordable plans that reach the success target. World-plan evaluations count affordable combinations multiplied by the number of worlds.

## 4. Try a worked example

Use the default seed **2027**, compound crisis, 120% shock, minimum service 48%, success rate 80%, and 12-credit budget.

- Baseline: 28 of 128 successful worlds (~22%).
- Selected plan: 112 of 128 (~88%).
- Cost: 12 credits.
- Chosen actions: Islanded microgrids (4), water reserves (3), rapid repair teams (5).
- Search: 97 affordable combinations, 12,416 world-plan evaluations and 2 qualifying plans.

Unselect Water reserves to compare a less expensive custom plan; restore the optimum afterward.

## 5. Method

A directed dependency matrix represents the effect of struggling services on others. Each simulated week applies direct damage, fraction-dependent recovery and cascading losses. Each action reduces damage, improves recovery or weakens cascades. The same seeded worlds are evaluated for every plan to make comparisons paired. The finite search exhaustively enumerates affordable intervention sets.

The objective prioritizes meeting the selected success threshold, then minimizes cost. For equally priced qualifying plans it prefers higher success, then greater mean minimum service. When none meets the threshold, it chooses higher success, followed by greater mean minimum service and lower cost.

## 6. Responsible interpretation

The output is for exploration, software demonstrations and hypothesis generation. It is not a forecast, probability estimate derived from real data, emergency planning tool, or validated scientific result. Every domain-specific coefficient, action cost and shock sequence is illustrative.

## 7. Privacy and security

The public Vercel app does not require account creation. It computes locally in the browser and has no user-input upload, database, analytics or third-party runtime dependencies. The hosting service necessarily handles ordinary HTTP delivery and may process request metadata. Never submit confidential information. Public client code can be inspected. See [SECURITY.md](../SECURITY.md).
