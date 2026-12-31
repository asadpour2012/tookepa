# Dashboard Ribbon Navigation Rules

## Scope

These rules govern the shared dashboard ribbon, including the Developer tab and other tabs that use the `large`, `compact`, or `inline` column variants.

## Column and command rules

1. A `large` command is a full-size primary action and occupies its own ribbon column.
2. A `compact` column is a vertical stack of linear options. Its commands are rendered one below another, not side-by-side.
3. **A compact column may contain at most three options.** This is a strict maximum, not a preferred target or a responsive suggestion.
4. Disabled options count toward the three-option maximum because they still occupy a visible row.
5. If a group needs more than three compact options, split them into adjacent compact columns. Preserve the original command order when filling columns; do not hide, truncate, or silently discard commands.
6. The current Developer tab follows this rule: each compact column contains three options. The large backup command remains a separate large column.
7. The `inline` variant is a distinct horizontal layout and is not a compact/linear column. Do not use it as a workaround to place more than three compact options in one column.

## Icon assignment rules

- Every visible command in every ribbon tab must have its own distinct, semantically appropriate icon assignment; do not reuse an icon for another command elsewhere in the ribbon.
- All ribbon command icons must use a consistent **monochrome outline SVG** style: no emoji, colored glyphs, filled pictograms, or decorative Unicode characters.
- Use `fill="none"`, `stroke="currentColor"`, consistent stroke width, and rounded line caps/joins. The icon must inherit the command label's color so hover and disabled states remain synchronized.
- Keep icon proportions and visual weight consistent across compact and large command sizes.
- Assign icons through the explicit tab-qualified command-icon registry, not broad label substring matching or positional/cyclic placeholders.
- If identical command labels occur in different tabs, use tab-qualified registry keys so those commands can still have distinct semantic icons.
- Tab-level navigation icons must also remain monochrome outline SVGs and visually consistent with command icons.
- Compact, inline, and large command renderers must all read from the same explicit registry; changing layout must not change or recycle an option's icon.

## Implementation requirements

- Keep the compact renderer vertically stacked (`flex-col`); do not render compact commands horizontally.
- Apply the Developer tab's hover behavior consistently to every enabled ribbon option in every tab and column type: hovering must not change the option's background, border, or surface. Only the icon and label change to the shared blue accent (`#0862d9`). Icons must inherit the option's text color so icon and label change together. Disabled options do not receive hover emphasis. Existing selected/active styling is separate from hover styling and must remain intact.
- Use `MAX_COMPACT_COMMANDS_PER_COLUMN = 3` and `createCompactColumns` when a command list must be divided into compact columns.
- Validate configured compact columns so a manually-authored column with more than three commands fails immediately rather than silently violating the navigation contract.
- Any future ribbon changes must preserve command labels, disabled states, destinations, selection behavior, and order while splitting columns.
- When changing a ribbon group, inspect the Developer tab's existing large/compact pattern before editing other tabs.
- All ribbon separators use the shared `tk-ribbon-separator` visual class: 1px solid `#d4d8e0`.
- Ribbon group separators and internal column separators share a minimum height of 72px, matching the large-command baseline. The group row must stretch its compact columns so an internal separator reaches the same full row height; do not let a divider's height be determined only by the number of commands in its own compact column.
- Use `tk-ribbon-separator--group` for a group's logical trailing edge and `tk-ribbon-separator--column` for an internal column's logical leading edge. These edge modifiers preserve the separator's structural position in both RTL and LTR; do not duplicate color, width, or border-style declarations in JSX.
- Keep separator placement and the ribbon's existing DOM/column structure unchanged when applying the shared visual contract.
- Render each ribbon section title below its commands, as in the Developer tab; section titles must not be placed above their command columns.

## Assessment navigation application

The Assessment ribbon is divided into two independent sections, following the same section pattern used by the Developer tab:

- **اسکن** contains the full-size **اسکن جامع** command and one compact column with the three scan-related commands.
- **آزمون‌ها** contains the five audience/test choices, split into adjacent compact columns containing **3 and 2** options.

Each section title is rendered **below** its own commands, matching the Developer tab. The section boundary supplies the vertical divider between the scan section and the test section; do not add a title above either section or an extra internal divider. The Specialized tests option remains disabled. Selecting an enabled audience retains the existing dashboard navigation and card-list behavior.

## Verification checklist

- [ ] No compact column contains more than three commands, including disabled commands.
- [ ] Compact commands are vertically stacked.
- [ ] Overflow is represented by additional adjacent compact columns, preserving order.
- [ ] Large commands remain visually distinct from compact columns.
- [ ] Disabled options remain disabled and visually muted.
- [ ] Every command across all tabs has a unique icon assignment, including commands with duplicate labels in different tabs.\n- [ ] No renderer uses repeated positional/cyclic placeholder icons or broad label-based icon inference.\n- [ ] Existing navigation destinations and audience-selection behavior remain unchanged.

