# Dashboard design audit — first pass

**Scope:** static source audit of the dashboard page and shared dashboard shell on `feature/assessment-routine-dashboard-integration`.
**Files inspected:**
- `apps/frontend/src/app/(dashboard)/dashboard/page.tsx`
- `apps/frontend/src/app/(dashboard)/layout.tsx`
- `apps/frontend/src/app/globals.css`

**Verification boundary:** this is a source-level audit only. No local browser session, screenshot, authenticated account, mobile device emulation, or Playwright run was available in the GitHub editing environment. Visual contrast findings should be confirmed with local browser screenshots after syncing and installing the toolchain.

## Findings

### P1 — Dashboard content surface and text contrast are inconsistent
- `apps/frontend/src/app/(dashboard)/layout.tsx:1025` sets the dashboard shell background to light gray (`#e0e3e8`).
- `apps/frontend/src/app/(dashboard)/dashboard/page.tsx:225` and subsequent dashboard cards use near-transparent white surfaces (`bg-white/[0.045]`) while their content is predominantly `text-white` / low-opacity white.
- The page's welcome hero has its own dark purple surface, but the following cards do not define a matching dark parent surface in the inspected page component.
- **Risk:** text and card boundaries can lose contrast against the light shell, making key dashboard information difficult to read.
- **Recommendation:** choose one deliberate surface strategy for the dashboard content. Either give the dashboard content region a sufficiently dark brand surface so the existing white card typography remains readable, or restyle cards with opaque/light surfaces and dark text. Do not mix translucent white cards with white text on a pale canvas. Confirm WCAG contrast ratios in the browser before finalizing.

### P1 — Nested `main` landmarks
- `apps/frontend/src/app/(dashboard)/layout.tsx:1351` renders the dashboard shell's `<main>`.
- `apps/frontend/src/app/(dashboard)/dashboard/page.tsx:191` renders another `<main>` inside that layout.
- **Risk:** nested main landmarks are invalid/ambiguous for assistive technology and make page structure harder to navigate.
- **Recommendation:** retain the layout's single page-level `<main>`; change the dashboard page's root element to a `<div>` or a semantically appropriate `<section>` with a heading.

### P2 — Shared dashboard navigation uses an unrelated bright-blue primary color
- `apps/frontend/src/app/(dashboard)/layout.tsx:1029` and `:1200` use `#0862d9` for the top bar and ribbon navigation.
- Tookepa's established brand anchors are `#39296a` and `#83205e`.
- **Risk:** the most prominent shared dashboard chrome competes with the brand palette and makes the dashboard feel disconnected from the product's own assessment/report surfaces.
- **Recommendation:** replace the blue with a restrained purple-led treatment using the existing design tokens; retain clear hover, selected, and focus states. Do not simply replace every blue with magenta—use a coherent hierarchy and accessible neutrals.

### P2 — Routine navigation label still exposes the old product name
- `apps/frontend/src/app/(dashboard)/layout.tsx:192` defines the growth tab label as `برنامه رشد`.
- The same file already contains Routine-specific translations such as `روتین`, `Routine`, `الروتين`, and `智能规划` in its locale map.
- **Risk:** the top-level navigation does not consistently reflect the approved Routine naming.
- **Recommendation:** use the canonical Routine label at the tab definition and verify fa/en/ar/zh rendering, including RTL/LTR alignment.

## Recommended implementation order

1. Fix the dashboard content surface/contrast strategy and verify it at desktop and mobile widths.
2. Remove the nested `main` landmark.
3. Align the dashboard ribbon/top-bar colors with Tookepa's brand tokens.
4. Correct the top-level Routine label and verify all locales.
5. Run the Web Design Guidelines audit and Playwright browser checks (keyboard, mobile, reduced motion, console, and primary navigation).

## Not changed in this audit

This pass records findings only. It does not change dashboard UI, APIs, database schema, assessment behavior, Routine capability state, or conversational AI. Implement the fixes in a follow-up focused UI change after browser screenshots are available.
