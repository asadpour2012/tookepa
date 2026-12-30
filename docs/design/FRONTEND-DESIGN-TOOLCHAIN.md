# Frontend design and browser toolchain

This setup is project-scoped. Run the installation commands from the repository root after syncing this branch. The GitHub editing environment cannot install packages into the developer's local Windows workspace.

## 1. Taste Skill — design direction and implementation

Install the frontend design skill into the repository's agent-skill directory:

```powershell
cd F:\server\www\tookepa
npx skills add Leonxlnx/taste-skill --skill design-taste-frontend
```

Use it for dashboard/product UI design, art direction, layout composition, responsive review, and browser-based visual critique. Keep its output constrained by Tookepa's `AGENTS.md` brand and product rules.

Upstream: https://github.com/Leonxlnx/taste-skill

## 2. Vercel Web Design Guidelines — UI quality audit

```powershell
npx skills add vercel-labs/agent-skills --skill web-design-guidelines
```

Use this after implementation to audit accessibility, focus behavior, forms, animation, typography, content handling, navigation, touch behavior, responsive layout, and localization.

Upstream: https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines

## 3. Playwright CLI — real-browser interaction

Install the CLI as a local development dependency (not globally):

```powershell
npm install --save-dev @playwright/cli
npx playwright-cli install
npx playwright-cli install --skills=agents
```

Then use the project-local executable with `npx playwright-cli`:

```powershell
npx playwright-cli open http://localhost:3000
npx playwright-cli snapshot
npx playwright-cli resize 1440 1000
npx playwright-cli screenshot --filename=dashboard-desktop.png
npx playwright-cli resize 390 844
npx playwright-cli snapshot
npx playwright-cli screenshot --filename=dashboard-mobile.png
npx playwright-cli console
npx playwright-cli close
```

The CLI is an agent-oriented browser control tool. It does not replace `@playwright/test` for repeatable automated end-to-end test suites and CI assertions. Add Playwright Test separately when the project is ready to maintain those tests.

Upstream: https://github.com/microsoft/playwright-cli
Documentation: https://playwright.dev/docs/getting-started-cli

## 4. Awesome Design — curated design research

No package installation is needed. Use the curated resources in [AWESOME-DESIGN-REFERENCES.md](./AWESOME-DESIGN-REFERENCES.md) when researching patterns, design systems, typography, iconography, and accessibility. Do not copy a reference wholesale or add every listed library to the application.

Upstream collection: https://github.com/oscarotero/awesome-design

## Recommended Tookepa workflow

1. Read `AGENTS.md` and the relevant product architecture document.
2. Use Taste Skill to establish a clear, brand-consistent direction.
3. Implement only the requested page/component and preserve existing product behavior.
4. Run Web Design Guidelines against the changed files.
5. Start the local frontend and use Playwright CLI at desktop and mobile widths; inspect keyboard flow, reduced motion, console output, and the main user journey.
6. Run frontend i18n, type-check, and production build checks.
7. Record any unverified behavior honestly; never claim a browser check that was not run.

## Local dependency note

The `npm install` command will update the root `package.json` and lockfile in the local checkout. Commit both generated changes on this feature branch after checking the diff; do not copy dependency versions manually into the lockfile. Skill installation may create `.agents/skills/` content. Commit the generated skill files if the team wants the exact skill snapshots shared across contributors.
