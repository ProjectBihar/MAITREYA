# Agent Instructions

**For any AI agent (or human) working in this repository.**
Read this file first, every session.

---

## 1. Mandatory reading order

1. `docs/CURRENT_STATE.md` — where the project actually is
2. `docs/IMPLEMENTATION_PLAN.md` — phased plan (impact vs effort), resume point, session log
3. `docs/DECISIONS.md` — what is already decided and why
4. `docs/ROADMAP.md` — original build phases 0–7 (partially superseded by IMPLEMENTATION_PLAN)
5. `docs/ARCHITECTURE.md` — how the system fits together
6. `docs/TECH_DEBT.md` — known problems you must not worsen
7. `docs/FEATURE_INVENTORY.md` — what exists; never rebuild it
8. `docs/EDITORIAL_STRATEGY.md` — the editorial system the product serves
9. `docs/PROJECT_VISION.md` — the bar everything must clear

Do not propose work that contradicts these documents. If a document seems wrong,
the correct move is to raise it and amend the doc with rationale — not to silently diverge.

## 2. Standing rules

- **Follow DECISIONS.md.** Architecture changes require a new D-entry with date,
  rationale, alternatives. No drive-by rearchitecting.
- **No duplicate functionality.** Check FEATURE_INVENTORY before building anything.
  If a Partial feature covers the need, extend it.
- **₹0 constraint (D-09)** governs dependency choices: free tiers/MIT licenses only.
- **Secrets:** service-role keys server-side only, never in client components or commits.
- **Respect the content model.** Until Phase 1 migration lands, do not add new
  ad-hoc block types or inline parsers — there are already too many.
- **Bounded queries only** on any code touching public paths (TD-07 rule).
- **Nothing fake ships.** Inert UI elements violate PROJECT_VISION principle 4.

## 3. Definition of Done (every unit of work)

1. `npm run build` passes
2. `npm run lint` passes
3. Publish-loop smoke test: write → save → publish → read on public site
4. No new TECH_DEBT without a same-session register entry + severity + fix target
5. Docs updated per §4

## 4. Memory-update protocol (after major work)

Update **in the same session** as the change:

| Change type | Files to update |
|---|---|
| Shipped a feature / changed status | FEATURE_INVENTORY.md, CURRENT_STATE.md |
| Completed a roadmap phase | ROADMAP.md (checklist), CURRENT_STATE.md |
| Made an architectural/product choice | DECISIONS.md (+ ARCHITECTURE if structural) |
| Discovered new debt | TECH_DEBT.md |
| Changed editorial system | EDITORIAL_STRATEGY.md |

CURRENT_STATE.md always carries its "Last updated" date — bump it honestly.

## 5. Preserve long-term coherence

- This project optimizes for durability over novelty: URLs, metadata, accessibility,
  and typography decisions are meant to survive years. When speed and permanence
  conflict, choose permanence and record why.
- Be sceptical of your own output: verify claims against files, run the build,
  smoke-test flows. Optimise for accuracy, not encouragement.
