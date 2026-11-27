# Age-in-place care economics (Casita & New Home)

**Date executed:** 2026-11-26

## Summary

Casita and new-home projections no longer borrow facility-tier or full-facility skilled nursing fees for the **Care cost** column. Age-in-place uses hourly ramps, skilled-at-home savings anchors, and separate **Living** expenses in projection detail. Facility path is unchanged.

## Design

### Facility vs age in place

| Path | Care cost | Living column |
|------|-----------|----------------|
| Care facility | Independent / assisted / skilled annual fees | $0 (meals and housing in fee) |
| Casita & new home | Paid caregiver hours only | Food, utilities, parent household costs (also in cash flow) |

### Pre-skilled (default 8 years)

- Paid care starts **year 4** of the pre-skilled block when horizon allows; years 1–3 have **$0** paid care.
- Even ramp **10 → 40** hours/week through end of pre-skilled years.
- If crossover is delayed past the pre-skilled block, hours stay at **40** until skilled-at-home begins.

### Skilled at home

- Hours ramp **40 → 70** evenly over skilled years.
- Annual cost = facility skilled annual minus interpolated savings vs weekly hours (anchors at 14, 35, 44, 70 hours/week).
- Conservative note in Defaults: even spread of hours and intensity.

### Defaults changed

- Facility assisted annual: **$74,400**
- New `ageInPlace` plan block; assisted facility rate does not drive onsite care.

## Change Summary (Execution)

### Completed

- `care.js`: `getAgeInPlaceCareCostForMonth`, savings curve, living helper; facility path unchanged.
- `projection.js`: onsite care + yearly summed care/living columns.
- `defaults.js`, `usePlanState.js`: `ageInPlace` defaults; timeline edits sync skilled crossover.
- `DefaultsTab`, `ProjectionTab`, `ScenariosTab`, `DecisionTab`: copy and controls.
- `compare.js`: CSV living columns.
- Tests updated; all passing.

### Files changed

| File | Change |
|------|--------|
| `src/lib/care.js` | Age-in-place engine |
| `src/lib/projection.js` | Wire + annual sums |
| `src/state/defaults.js` | `ageInPlace`, assisted $74,400 |
| `src/state/usePlanState.js` | Merge + crossover sync |
| `src/components/tabs/DefaultsTab.jsx` | Age-in-place UI |
| `src/components/tabs/ProjectionTab.jsx` | Living column + help |
| `src/lib/care.test.js` | New cases |
| `src/lib/projection.test.js` | Divergence + living |
| `src/lib/compare.js` | CSV columns |
| `Files/Change-Summary-Age-In-Place-Care.md` | This doc |

### Planning horizon (add-on)

- Defaults and Scenarios: **Total planning horizon** (default 15, clamp 5–40).
- Decision **Wealth over time** chart and Projection tables scale to the chosen length.

### Not in this release

- Phase 2: Cloudflare D1, auth, named plans, admin defaults (per plan).