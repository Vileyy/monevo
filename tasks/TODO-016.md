+++
id = "TODO-016"
title = "Fix budget hero header overflow on narrow screens and long locale labels"
status = "done"
prio = "P6"
bucket = "Cleanup"
area = "Insights/Budgets"
agent = "Vileyy"
commit = "e849950"
created = "2026-12-14"
updated = "2026-12-16"
+++
# TODO-016 · Fix budget hero header overflow on narrow screens and long locale labels

## Context

`BudgetSummaryHero` (Insights → Ngân sách) lays the hero header out as one
non-wrapping row: the "NGÂN SÁCH HÀNG THÁNG" subtitle + total amount on the left
and the `Cập nhật ngân sách` pill on the right (`frontend/src/features/budgets/components/BudgetSummaryHero.tsx`,
`styles.cardHeader` / `styles.addButton` / `styles.cardTotal`).

On a narrow phone (≈360 dp and below) with the Vietnamese locale, the label
`Cập nhật ngân sách` is much wider than the English `Update budget`, so the pill
is pushed past the card's right edge and gets clipped by the screen: the button
loses its rounded right side and the `+` icon is squeezed. The English build fits,
so the bug only shows up in `vi` (and would also hit any other long locale).

Related tight rows in the same screen worth checking at the same time:
`BudgetCard` (`Hạn mức: …` + edit/delete actions) and the month selector row.

## Acceptance criteria

- [ ] **AC-1 —** On a 320–360 dp wide screen, the hero shows the amount and the
      budget button fully inside the card, with no clipping and no text cut off,
      in both `en` and `vi`.
- [ ] **AC-2 —** The hero header adapts instead of overflowing: either the button
      moves below the amount when the row does not fit, or the label truncates to
      a single line with the pill keeping its rounded shape; no fixed pixel widths
      that assume the English string length.
- [ ] **AC-3 —** The button keeps a ≥44 dp tap target and its accessibility label
      (`budgets.updateBudgetA11y` / `budgets.setBudgetA11y`) in both locales.
- [ ] **AC-4 —** `BudgetCard` and the month selector row are verified at the same
      widths and no longer clip their `Hạn mức` / month text in `vi`.
- [ ] **AC-5 —** Unit test added/updated (`frontend/test/**/*.test.ts`) covering the
      layout branch that now handles the narrow / long-label case, per AGENTS.md §8.

## Notes

- Files likely to change: `frontend/src/features/budgets/components/BudgetSummaryHero.tsx`,
  `frontend/src/features/budgets/components/BudgetCard.tsx`.
- Verify with the Expo dev client on a small device or an emulated 360×640 viewport,
  switching the app language between `en` and `vi`.
- Prefer intrinsic layout (`flexWrap`, `flexShrink`, `numberOfLines`) over
  `Dimensions` checks — the app supports rotation and tablets.
