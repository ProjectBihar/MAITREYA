# Editorial Strategy

**Last updated:** 2026-09-16
Design target: a solo-founder newsroom that can scale to a small team without
rearchitecting. Benchmark: Aeon's calm essayism + Economist's evidentiary discipline.

---

## 1. Publication workflow (state machine)

```
drafting → editing → fact-check → ready → scheduled → published → corrected
    ▲                                                        │
    └────────────────── returned ◀───────────────────────────┘
```

| State | Meaning | System support |
|---|---|---|
| drafting | Active writing in Tiptap; autosaved | Phase 1 |
| editing | Structure/style pass complete draft | status field exists today |
| fact-check | Claims verified, sources linked | checklist field — Phase 7 |
| ready | Approved for release | status value |
| scheduled | Future publish_at set | Phase 7 lazy-eval |
| published | Live | exists today |
| corrected | Post-publication fix w/ visible correction note | trust page + field — Stage 3 |

Solo reality today: founder flows drafting→published directly. The state machine
exists so that adding collaborators later is configuration, not rearchitecture.

## 2. Fact-checking protocol (per piece)

1. Every statistic links to its primary source (inline or footnote).
2. Named claims about individuals require documented confirmation before publish.
3. Sensitive pieces get a 24-hour cooling period between "ready" and publish.
4. Corrections policy: published corrections are appended visibly, never silently edited.

## 3. Author management

- Authors table already models name/bio/avatar (`authors`) — author pages ship Phase 3.
- Every article carries exactly one author byline; institutional pieces use the masthead voice.
- Author identity is a trust asset: bios list credentials/affiliations, mirroring Aeon's contributor pages.

## 4. Topic & taxonomy management

| Layer | Tool | When |
|---|---|---|
| Categories (sections) | `categories` table (exists) — e.g., Economy, Policy, Culture, Land & Water | Phase 3 pages |
| Series | grouped long-run investigations with landing pages | Stage 3 |
| Tags | fine-grained cross-cutting index | Stage 3 |

Editorial rule: one primary category per piece (drives section placement); tags never substitute for category thinking.

## 5. Search & discovery loops

1. **Homepage curation:** position 1 is the unique lead; positions 2–4 are manually ordered first in the continuous story grid, followed by recent stories. Do not split that grid into labeled “In This Issue” and “Latest” tiers.
2. **Section ecosystems:** category pages + related-by-category keep readers in-topic.
3. **Most Read:** real view counter feeds social-proof placement.
4. **Search:** client-side over small index first (Phase 3).
5. **Newsletter:** immediate email on first publication only — the retention engine.
6. **Off-site:** OG images + RSS make every piece travel well.

## 6. Reader engagement ladder

Anonymous reader → email subscriber → engaged regular (returns via newsletter)
→ supporter (Stage 4 membership path: free→supporter→member, Guardian/Aeon model).

Principles: no dark patterns; engagement is earned through quality; unsubscribe
is one click and honored instantly.

## 7. Content taxonomy of formats

Essay (default) · Reportage · Argument/Opinion · Interview · Explainer · Data story.
Format renders as the kicker label ("ESSAY · ECONOMY") — format field arrives
with Phase 4 SEO work; kicker text is hardcoded until then.

## 8. Membership strategy (Stage 4 horizon)

Free for all readers at launch. Membership readiness means: clean reader records,
newsletter health, and analytics loop exist *before* any ask for money. No paywall
is planned; support-model like Aeon/Guardian if pursued.
