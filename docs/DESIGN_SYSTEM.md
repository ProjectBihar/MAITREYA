# MAITREYA design system

The CSS custom properties in `app/globals.css` are the source of truth. This
document explains their use; it does not introduce a second theme layer.

## Identity

- P22 Mackinac Book (`--serif`) is the editorial display face. Calluna
  (`--body`) is the reading and public-interface face. Both are self-hosted in
  `app/layout.tsx`. Next.js-generated class names are build artifacts and must
  not be referenced directly.
- The admin uses `--ui` for dense controls and navigation, with Mackinac for
  editorial headings and article titles, and Calluna for article prose and
  standfirsts. This distinction is intentional.
- The publication uses white paper, near-black ink, the existing pale blue
  (`--blue`) for curated or related stories, and the existing warm cream
  (`--surface-cream`) for the menu and footer. Do not swap these surfaces for
  generic dashboard colours.

## Tokens and use

| Purpose | Token | Use |
| --- | --- | --- |
| Primary text | `--ink` | Headlines, body text, primary controls |
| Secondary text | `--muted` | Public metadata and secondary copy |
| Warm secondary text | `--muted-warm` | Cream surfaces and admin metadata |
| Public paper | `--paper` | Reading and form surfaces |
| Curated field | `--blue` | Editor's Picks and More from MAITREYA |
| Warm field | `--surface-cream` | Public menu and footer |
| Admin workspace | `--surface-admin` | Editing canvas |
| Admin navigation | `--surface-admin-nav` | Sidebar and login surroundings |
| Quiet divider | `--line` | Public separators |
| Warm divider | `--line-warm` | Cream and admin separators |
| Control divider | `--line-control` | Input and secondary-button borders |
| Form success/error | `--success`, `--error` | Visible status messages |
| Admin focus | `--focus-admin` | Admin keyboard focus |

`--width-editorial` bounds the public content and navigation surface;
`--width-reading` bounds long-form text; `--width-admin` is the broader editing
workspace. The public site and admin deliberately use different widths.

Use `--space-1` through `--space-7` for recurring 8, 12, 16, 24, 32, 48,
and 64px intervals. Optical exceptions are appropriate for headline leading,
artwork crops, and the cover-image-centred carousel controls. Use
`--radius-subtle` for rectangular forms and admin controls, and
`--radius-pill` only where the current identity uses a true pill, such as
newsletter fields. Avoid card shadows; the login and floating editor overlays
may use a subtle shadow to establish depth.

## Type and controls

Editorial headings use Mackinac at the size appropriate to their context,
with restrained negative tracking. Long-form body copy uses the article tokens
(`--article-font-size`, `--article-line-height`, `--article-width`, and
`--article-paragraph-space`). The article title, subtitle, byline, caption,
and footnotes are distinct roles and should not be forced onto one numeric
scale. Small uppercase labels use consistent tracking, but must remain legible.

Public links gain a discreet underline or opacity change on hover and retain
visible keyboard focus. Public buttons use Calluna and the editorial ink.
Admin buttons and inputs use the UI face, a minimum 44px principal control
height, a restrained rectangular radius, visible focus, and clear disabled
states. The editor title and article body are intentional type exceptions.

Feedback uses the shared `.form-status` variants. Newsletter and contact forms
share success and error colours; the article and homepage newsletter forms
share one field treatment. Loading skeletons should match the geometry of
the content they represent.

## Responsive and motion rules

Public content uses the existing 1120px container, a three-column story grid
on wide screens, and a single readable column on narrow screens. The menu is
a full-height editorial surface on desktop and mobile. The admin sidebar
becomes a horizontally navigable top bar on smaller screens. Touch controls
must retain usable targets and must not rely on hover for meaning.

Motion is limited to small affordances and the Editor's Picks slide. Use
`--motion-ease` and respect `prefers-reduced-motion`. Avoid decorative page
transitions and automatic carousel movement.

The product has no dark-mode theme at present; introducing one would require
an editorial colour decision rather than an automatic inversion. Inline style
values remain where they represent runtime geometry (the carousel track,
floating editor tools, and skeleton shapes) or Next.js Open Graph image output.

## Audit notes

The 2026-09-16 audit found repeated near-identical cream, muted text, divider,
and status colours; a broad `button` font rule that crossed public and admin
contexts; status colours embedded inline in two forms; inline one-off error
and 404 page styling; loading geometry from an earlier newsletter design;
and an unused legacy admin dashboard stylesheet preceding the current shell.
The obsolete selectors were removed only after checking their use in route
components. Auth, publishing, and article-management behavior are not governed
by these design tokens.

## Editorial workspace (2026-09-18)

The admin interface now uses a dedicated `app/admin/editorial-workspace.css` layer, loaded after the existing admin stylesheet. It reuses the publication's Mackinac/Calluna pairing, ink, warm paper, pale blue curation surface, and existing control tokens. The UI font stays compact for dense editorial controls.

The persistent rail groups writing, homepage curation, and library destinations. At tablet widths it becomes a horizontal navigation strip. The Articles page reads as an index with ruled rows. The article form separates the manuscript (headline, standfirst, body) from the story settings and cover; on narrow screens the settings sit between the headline and body. Media cards show art and basic context first, with metadata fields in a disclosure. Author and section records similarly expand only for editing. These are presentation changes: save, publish, media, taxonomy, and authorization operations retain their existing handlers.

The admin uses 2px rectangular controls, quiet rules, a 42px principal control height, restrained hover changes, and the existing reduced-motion setting. No new font or UI dependency is introduced.
