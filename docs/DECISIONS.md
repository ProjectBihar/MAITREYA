# Decision Log

**Format:** Date · Decision · Rationale · Alternatives considered · Status
**Rule:** every significant architectural/product/infrastructure decision is recorded here.
Agents must consult this log BEFORE changing architecture.

---

## D-01 · 2026-08-23 — Deployment target: Vercel
- **Rationale:** ISR, `@vercel/og` OG-image generation, zero-ops; hobby tier free (₹0 constraint).
- **Alternatives:** VPS self-host (adapter work, loses edge primitives), undecided/portable static.
- **Status:** Adopted.

## D-02 · 2026-08-23 — Editor engine: Tiptap, native JSON storage
- **Decision:** Tiptap (MIT core) as the writing surface; articles.content stores Tiptap JSON; public renderer rewritten (~200 lines) to render it. One-time migration script converts legacy ContentBlock JSON.
- **Rationale:** best ecosystem/smoothness for a world-class bar; native storage beats permanent bidirectional bridging; migration cost trivial at current article count.
- **Alternatives:** EditorJS (JSON matches old model but weaker plugins/UX); polish existing textareas (never reaches bar).
- **Status:** Adopted.

## D-03 · 2026-08-23 — Phase reorder: admin before reader-typography
- **Rationale:** Tiptap migration changes the content format the public renderer consumes; polishing the old renderer first would be thrown away.
- **Status:** Adopted (master order: 0 stabilize → 1 writing → 2 reader → 3 discovery → 4 SEO → 5 perf → 6 newsletter → 7 power tools).

## D-04 · 2026-08-23 — Admin visual direction: light editorial
- **Rationale:** continuity with the journal's paper aesthetic; single-theme focus beats split effort.
- **Alternatives:** dark pro-tool; both + toggle (more work).
- **Status:** Adopted.

## D-05 · 2026-08-23 — Keep all E3 power features (revisions, scheduling, SEO fields, ⌘K)
- **Rationale:** all three headline features are cheap at this scale and define newsroom maturity; no trimming needed.
- **Status:** Adopted.

## D-06 · 2026-08-23 — Newsletter trigger: Route Handler (Option A)
- **Decision:** after successful publish insert, admin form calls server-side `/api/newsletter/send`; idempotency via `articles.newsletter_sent`; retry affordance in admin.
- **Rationale:** entire editorial flow already runs through admin UI; keeps RLS-based client flow intact; Edge-Function webhook adds Deno deploy complexity for a Studio-direct-publish case that doesn't exist.
- **Alternatives:** Supabase DB webhook → Edge Function (covers Studio publishes; more moving parts).
- **Tradeoff accepted:** Studio-direct publishes won't email.
- **Status:** Adopted.

## D-07 · 2026-08-23 — Newsletter provider: Brevo live, Resend dormant behind abstraction
- **Decision:** `lib/newsletter/provider.ts` interface keyed off `EMAIL_PROVIDER` env var; Brevo implementation active (no domain needed — OTP sender verification); Resend implementation written but dormant until custom domain exists (SPF/DKIM flip = config only).
- **Rationale:** founder has no domain today but wants domain-ready architecture; Brevo free tier 300/day fits small list; both ₹0.
- **Alternatives:** Gmail SMTP (deliverability/account-reputation risk); SES (technically paid).
- **Status:** Adopted.

## D-08 · 2026-08-23 — Language posture: English-first, Hindi-ready foundations
- **Rationale:** bilingual later chosen explicitly; reserve Devanagari-capable font pairing and centralized copy now so locale routing needs zero rework of foundations.
- **Status:** Adopted.

## D-09 · 2026-08-23 — Hard constraint: ₹0 infrastructure; exclusions
- **Decision:** no paid services anywhere (Vercel Hobby, Supabase Free, MIT/free-tier deps only). Explicitly excluded until revisited: real-time collaboration, multi-user role systems, comments platform, paid APIs.
- **Rationale:** pre-launch economics; tiny reader base.
- **Status:** Adopted (standing constraint).

## D-10 · 2026-08-23 — Institutional memory system adopted
- **Decision:** `/docs/*` files are persistent project memory; same-session update protocol after major work (see AGENT_INSTRUCTIONS.md). Batch 1 created all nine docs and untracked `.next/`.
- **Rationale:** transform repo from codebase into durable publication platform.
- **Status:** Adopted; Batch 1 executed.

## D-11 · 2026-08-23 — Roadmap stage framework locked
- MVP → Professional Publication → World-Class Publication → Industry-Leading Platform; phases 0–7 nested across Stages 1–3; Stage 4 horizon unprioritized.
- **Status:** Adopted.

## D-12 · 2026-08-23 — Admin authorization: env allowlist with graceful degrade
- **Decision:** `/admin/*` requires the session email to appear in `ADMIN_EMAILS`
  (comma-separated env var). Non-admin sessions are redirected to login with a
  `denied=1` notice. When the variable is UNSET, authenticated users still pass
  (avoiding founder lockout on fresh setups) but a server warning logs per request
  and a red banner renders in the dashboard until configured.
- **Rationale:** no schema changes or service-role key needed today; hardens the
  TD-02 gap immediately; degrade-loudly beats lock-out for a solo pre-launch founder.
- **Alternatives:** `admin_users` table + RLS check (requires cloud schema change +
  versioning first); Supabase role claims (needs auth admin setup). Both revisit-worthy
  if team grows; see D-09 exclusions.
- **Status:** Implemented in Phase 0. ADMIN_EMAILS configured 2026-08-23 (verified live: warning silenced, allowlist active).

## D-13 · 2026-08-23 — Content-format transition: dual-format read, self-healing writes
- **Decision:** public renderer (`lib/render-content.tsx`) supports BOTH storage
  formats indefinitely — legacy block arrays and Tiptap JSON docs. The editor
  converts legacy → Tiptap when an article is opened; every save thereafter
  stores Tiptap JSON. No one-shot database migration is performed.
- **Rationale:** zero-risk transition with no service-role key or migration
  tooling required; articles heal to the new format as they are edited;
  one shared renderer guarantees preview == public output by construction.
- **Alternatives:** one-time conversion script (needs service key + backup
  choreography for marginal benefit at current article count).
- **Status:** Implemented in Phase 1.

## D-14 · 2026-08-23 — Editor scope: drag-handle reordering deferred (see TD-17)
Tiptap's drag-handle extension is paid; hand-rolling ProseMirror drag layers
was judged disproportionate. Bubble menu, slash menu, markdown shortcuts,
inline image uploads w/ metadata panel, autosave, ⌘S/⌘↵ shipped instead.
**Status:** Adopted; revisit trigger recorded in TD-17.

## D-15 · 2026-08-23 — Type system: Newsreader + Tiro Devanagari Hindi (both OFL)
- **Decision:** single variable serif (Newsreader, optical sizing) serves
  display AND text; Devanagari-capable Tiro loaded but preloading disabled
  until the Hindi edition. Commercial faces from the old stack (P22 Mackinac,
  IvarText) dropped — unlicensed and unverifiable.
- **Rationale:** ₹0 constraint (D-09) rules out commercial licensing; Newsreader
  was designed for immersive on-screen reading; opsz axis delivers the
  display/text contrast the two-family stack pretended to have.
- **Alternatives:** Fraunces display + Lora text (heavier bundle, two files more);
  keeping CDN fonts (licensing/GDPR/reliability risk — TD-06).
- **Status:** Implemented Phase 2.

## D-16 · 2026-08-23 — Headless browser verification as standing practice
Client-side behaviors are verified via Playwright against a dev-only harness
route (`app/editor-harness`, 404s in production). First run caught a real bug:
StarterKit's `# ` rule targets H1 while schema allowed only H2/H3 → silent no-op.
**Status:** Adopted; script at `scripts/e2e-editor.mjs`.
