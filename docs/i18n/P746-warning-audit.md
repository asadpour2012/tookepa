# P746 — i18n warning audit and baseline hygiene

## Scope and evidence

This audit is based on the successful Frontend Validation workflow for commit 22b18b96f15fcfd73b649713c8658cd9dc2afbba (run #179, 2026-12-26). The CI command reported 86 warning occurrences, 0 errors, and no warning signature absent from the existing baseline.

The checker emits repeated occurrences for some signatures. After deduplication, the current source produces 82 unique warning signatures. The baseline contained 104 signatures, of which 22 were no longer emitted by the current source. P746 removes only those stale signatures; it does not mark the remaining warnings as resolved.

## Current warning inventory

| Category | Unique signatures | Assessment |
|---|---:|---|
| Physical left/right utility classes | 54 | Heuristic RTL/LTR review required; decorative absolute positioning may be intentional, while semantic alignment and spacing should use logical utilities. |
| Visible JSX text | 10 | Treat as localization debt unless the text is a documented brand, technical literal, or non-linguistic decorative marker. |
| Textual JSX attributes | 6 | Review alt, title, placeholder, and ARIA text; user-facing and accessibility copy should be localized. |
| Possibly unused Persian dictionary keys | 12 | Heuristic only. Search all direct, indirect, and dynamic consumers before deleting a key. |
| Total | 82 | No new signatures against the previous baseline. |

The raw CI output count (86) and unique signature count (82) are different measures; the baseline stores unique signatures.

## Changes in P746

- Add a safe prune:i18n-baseline command.
- Pruning retains only currently emitted signatures that already exist in the baseline.
- If a new warning signature or any i18n error is present, pruning refuses to write the baseline.
- Remove 22 stale signatures from the baseline, retaining the 82 currently observed signatures.
- Clarify the baseline maintenance rules in I18N_DEVELOPMENT.md.

## Explicitly not changed

- No user-facing strings, translations, or layout classes are changed in this audit.
- Homepage components are intentionally left untouched while the homepage design remains under finalization and page-by-page localization is paused.
- No existing warning is silently reclassified as resolved or ignored.
- No translation keys are deleted based only on the heuristic unused-key warning.

## Remediation plan

1. After homepage design is finalized, review semantic and decorative directional classes separately and validate both RTL and LTR layouts.
2. Resolve hardcoded user-facing JSX and accessibility text with reviewed fa, en, ar, and zh values.
3. Investigate possibly unused keys with repository-wide usage checks before removing any key.
4. Keep CI rejecting every warning signature that is not already tracked or explicitly reviewed.

## Verification

- Frontend CI must run check:i18n, TypeScript type-check, and production build.
- The baseline diff must contain only removed stale signatures; it must not add new signatures.
- The pruning mode must fail without writing when new warning signatures exist.
