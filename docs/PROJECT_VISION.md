# Project Bihar Journal — Vision

**Last updated:** 2026-08-23
**Maintainer note:** This document changes rarely. Amend only with explicit founder sign-off.

---

## Mission

Ideas, evidence, and stories for Bihar's next chapter.

Project Bihar Journal exists to give Bihar a serious, world-class home for
long-form ideas — essays, reportage, and argument that treat the state's
future with the intellectual seriousness of a global publication.

## Editorial philosophy

Modeled on the essay tradition of **Aeon** and **Noema**, with the evidentiary
rigor of **The Economist**:

1. **Essays over posts.** Every piece is written to be worth reading in five years.
2. **Evidence over vibes.** Claims carry sources; numbers carry context.
3. **Bihar as subject, not backdrop.** Not coverage *about* Bihar — thinking *from* it.
4. **Slow, curated volume.** A small number of excellent pieces beats a stream.
5. **Beautiful reading.** Typography and pacing are part of the argument.

## Target audience

- Primary: English-literate Biharis (home and diaspora) invested in the state's trajectory.
- Secondary: policymakers, journalists, academics, and general readers of serious
  non-fiction interested in Indian development stories.
- Future: Hindi-first readers (see Long-term vision). All foundations are built
  bilingual-ready from day one.

## Benchmarks

We hold ourselves to the digital standards of:

| Publication | What we take from them |
|---|---|
| The New York Times | Product craft, performance discipline, trust infrastructure |
| Aeon | Essay typography, timeless design, reader calm |
| Noema | Visual identity, art direction, idea-driven framing |
| The Atlantic | Feature storytelling structure, section ecosystems |
| The Economist | Evidentiary tone, editorial consistency, charts/data care |

## Product principles

1. **Reader first, always.** No dark patterns, no interruption of the reading act.
2. **Zero-cost infrastructure until scale demands otherwise.** Every rupee spent
   must earn its place. Free tiers first: Vercel Hobby, Supabase Free,
   Tiptap MIT core, Brevo/Resend free tiers.
3. **Curation is a feature.** Featured flags, editorial order, and "Most Read"
   are editorial instruments, not decoration.
4. **Nothing fake.** Any UI element that appears functional must function or not ship.
5. **Institutional memory.** `/docs` is the project's brain; code without memory is debt.

## Design principles

- Light, paper-like surfaces; ink-dark type; generous whitespace.
- **P22 Mackinac W01 Book** for headlines and display text (loaded from CDN);
  **Calluna** for body text (self-hosted via next/font/local). This pairing is
  the founder's aesthetic verdict (D-17) and is not to be changed without explicit
  founder sign-off.
- One serif voice for identity, one for reading comfort; Devanagari-capable
  pairing reserved for the Hindi future.
- Photography treated as journalism: mandatory alt text, caption, credit fields
  exist throughout the media model (`media` table) and must stay mandatory at the editor level.
- Motion only where it aids comprehension (progress bar, transitions), never decoration.

## Technical principles

1. **Evidence-based decisions** recorded in `docs/DECISIONS.md`.
2. **One way to do things.** Shared components over copy-paste; one content schema; shared types in `lib/types.ts`.
3. **Server-side secrets only.** Service-role keys never reach the browser.
4. **Bounded queries everywhere.** No unbounded table scans on public paths.
5. **The build must always pass.** `npm run build` green is the floor, not the goal.
6. **Portable by default.** Standard Next.js patterns; avoid lock-in unless the
   trade-off is recorded here.

## Long-term vision

- **Stage 4 platform:** membership-ready publication (free → supporter → member),
  Hindi edition sharing one CMS, audio editions, anthology/series retrospectives.
- The Journal becomes the reference archive for serious writing about Bihar —
  which means URLs, metadata, and accessibility must survive decades, not trends.

## Explicitly out of scope (for now)

Real-time collaboration, multi-user role systems, paid infrastructure services,
comments moderation systems. See `DECISIONS.md` D-09 before proposing these.
