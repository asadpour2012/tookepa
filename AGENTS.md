# Tookepa — Agent & Engineering Guidelines

## Product direction and scope
- Tookepa is a Persian-first, multilingual platform for talent discovery, assessment, personal development, and collaboration.
- Prioritize Assessment, Routine, and the independent Assessment Report Engine.
- Conversational AI assistant development is paused. Do not resume, refactor, benchmark, or expand it unless the user explicitly asks.
- The Report Engine must remain independent of the conversational assistant and its `LlmProvider`/gateway configuration.
- Do not activate unfinished features or present planned capabilities as working. Disabled or unavailable states must be truthful.

## Brand and visual identity
- Product name: Tookepa / توکپا.
- Brand colors: deep purple `#39296a` and magenta `#83205e`. Use supporting neutrals with deliberate contrast; do not introduce unrelated primary colors.
- Typography: Vazirmatn for interface text and Lalezar only where a display/brand treatment is appropriate.
- Avoid childish/cartoon visuals, generic AI imagery, excessive glow, ornamental gradients, visual clutter, and gratuitous animation.
- Give forms, dialogs, cards, and content regions clear surface contrast; white text must never sit on a pale/near-white surface.
- Preserve the established visual language across dashboard, Assessment, Routine, reports, and account onboarding.

## Internationalization and accessibility
- Support `fa`, `en`, `ar`, and `zh`; Persian and Arabic are RTL, English and Chinese are LTR.
- Never hardcode user-facing copy in a single locale. Update all locale dictionaries and run the i18n checker.
- Use semantic landmarks (one main landmark per page), correctly associated form labels, accessible names for icon-only controls, visible keyboard focus, and keyboard-operable interactions.
- Respect `prefers-reduced-motion`; do not use `transition: all`.
- Format dates, numbers, and currency with locale-aware APIs/helpers.
- Keep layouts usable at narrow mobile widths and with long translated strings.

## Engineering and safety
- Inspect the target branch, relevant files, and existing tests before editing.
- Keep changes scoped; do not rewrite unrelated modules or generated files.
- Never expose secrets, tokens, personal data, or private environment values in code, logs, screenshots, or documentation.
- Do not run database migrations or change persistent runtime configuration without explicit approval.
- Do not fabricate data, metrics, provider success, browser results, or feature availability.
- Add/adjust tests for behavior changes. Run the relevant checks and report exactly what was and was not verified.
- Preserve local user changes; never use destructive reset/clean/stash operations without explicit permission.
- Prefer Git-first changes on a focused feature branch and a Draft PR. Do not merge unless explicitly requested.

## Frontend workflow
1. Read this file and the relevant product/architecture docs.
2. For design work, use the Taste Skill for direction and composition, then Web Design Guidelines for an accessibility/UX audit.
3. Use Playwright CLI for real-browser inspection at desktop and mobile sizes; test the main action, keyboard navigation, console errors, and reduced motion.
4. Fix high-impact contrast, hierarchy, responsive, and interaction problems before decorative details.
5. Run:
   - `npm run check:i18n`
   - `npm run type-check --workspace=@tookepa/frontend`
   - `npm run build --workspace=@tookepa/frontend`
6. For backend changes, run the focused tests, backend test suite, and backend build as appropriate.

## Design references
- Use `docs/design/AWESOME-DESIGN-REFERENCES.md` as a curated starting point, not as a requirement to copy other products.
- Prefer original compositions consistent with Tookepa's brand and user tasks. Credit and verify licenses before reusing external assets.
